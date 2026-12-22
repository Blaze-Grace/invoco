'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { isSupabaseConfigured } from '@/lib/supabase/admin';
import { projectCreateSchema } from '@/lib/validation';

const VALID_PROJECT_STATUSES = [
  'planning',
  'active',
  'in_review',
  'completed',
  'on_hold',
  'cancelled',
] as const;

export type ProjectStatus = (typeof VALID_PROJECT_STATUSES)[number];

export async function createProjectAction(formData: FormData | Record<string, unknown>) {
  try {
    const raw =
      formData instanceof FormData
        ? {
            client_id: formData.get('client_id'),
            name: formData.get('name'),
            description: formData.get('description'),
            service_type: formData.get('service_type') || 'discord_studio',
            billing_model: formData.get('billing_model') || 'milestone',
            budget: formData.get('budget') || 0,
            currency: formData.get('currency') || 'USD',
            status: formData.get('status') || 'active',
            start_date: formData.get('start_date') || null,
            target_end_date: formData.get('target_end_date') || null,
          }
        : formData;

    const parsed = projectCreateSchema.parse(raw);

    if (!isSupabaseConfigured()) {
      return { ok: true, id: '33333333-3333-4333-8333-333333333301' };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    const { data, error } = await supabase
      .from('projects')
      .insert({
        workspace_id: workspace.id,
        ...parsed,
        currency: parsed.currency || workspace.default_currency,
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath('/projects');
    revalidatePath(`/clients/${parsed.client_id}`);
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to create project' };
  }
}

export async function updateProjectStatusAction(id: string, status: ProjectStatus) {
  try {
    if (!VALID_PROJECT_STATUSES.includes(status)) {
      return { ok: false, error: 'Invalid project status' };
    }

    if (!isSupabaseConfigured()) {
      return { ok: true, status };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const { error } = await supabase
      .from('projects')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/projects');
    revalidatePath(`/projects/${id}`);
    revalidatePath('/dashboard');
    return { ok: true, status };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update status' };
  }
}
