'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { milestoneCreateSchema, milestoneStatusSchema } from '@/lib/validation';
import { assertTransition, FSM, MilestoneStatus } from '@/lib/fsm';

export async function createMilestoneAction(formData: FormData | Record<string, unknown>) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const raw =
      formData instanceof FormData
        ? {
            project_id: formData.get('project_id'),
            title: formData.get('title'),
            description: formData.get('description'),
            amount: formData.get('amount') || 0,
            currency: formData.get('currency') || workspace.default_currency,
            due_date: formData.get('due_date') || null,
            sort_order: formData.get('sort_order') || 0,
          }
        : formData;

    const parsed = milestoneCreateSchema.parse(raw);

    const { data, error } = await supabase
      .from('milestones')
      .insert({
        workspace_id: workspace.id,
        ...parsed,
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/projects/${parsed.project_id}`);
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to create milestone' };
  }
}

export async function updateMilestoneStatusAction(input: { id: string; status: MilestoneStatus }) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const parsed = milestoneStatusSchema.parse(input);

    const { data: current, error: fetchErr } = await supabase
      .from('milestones')
      .select('id, project_id, status')
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id)
      .single();

    if (fetchErr || !current) return { ok: false, error: 'Milestone not found' };

    assertTransition('Milestone', FSM.milestone, current.status as MilestoneStatus, parsed.status);

    const { error } = await supabase
      .from('milestones')
      .update({
        status: parsed.status,
        completed_at: parsed.status === 'approved' || parsed.status === 'billed' ? new Date().toISOString() : null,
      })
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/projects/${current.project_id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update milestone status' };
  }
}

