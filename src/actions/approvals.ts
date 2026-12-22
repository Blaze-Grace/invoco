'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { approvalCreateSchema, approvalReviewSchema } from '@/lib/validation';
import { assertTransition, FSM, ApprovalStatus } from '@/lib/fsm';

export async function createApprovalAction(formData: FormData | Record<string, unknown>) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const raw =
      formData instanceof FormData
        ? {
            project_id: formData.get('project_id'),
            client_id: formData.get('client_id'),
            milestone_id: formData.get('milestone_id') || null,
            title: formData.get('title'),
            deliverable_url: formData.get('deliverable_url') || null,
            notes: formData.get('notes') || null,
          }
        : formData;

    const parsed = approvalCreateSchema.parse(raw);

    const { data, error } = await supabase
      .from('approvals')
      .insert({
        workspace_id: workspace.id,
        ...parsed,
        deliverable_url: parsed.deliverable_url || null,
        status: 'pending',
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };
    revalidatePath(`/projects/${parsed.project_id}`);
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to create approval item' };
  }
}

export async function reviewApprovalAction(input: {
  id: string;
  status: 'approved' | 'changes_requested';
  reviewed_by: string;
  feedback?: string | null;
}) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const parsed = approvalReviewSchema.parse(input);

    const { data: current } = await supabase
      .from('approvals')
      .select('id, project_id, status')
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!current) return { ok: false, error: 'Approval item not found' };
    assertTransition('Approval', FSM.approval, current.status as ApprovalStatus, parsed.status);

    const { error } = await supabase
      .from('approvals')
      .update({
        status: parsed.status,
        reviewed_by: parsed.reviewed_by,
        reviewed_at: new Date().toISOString(),
        feedback: parsed.feedback || null,
      })
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath(`/projects/${current.project_id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to review approval' };
  }
}

