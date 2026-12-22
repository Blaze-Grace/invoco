'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { agreementCreateSchema, agreementSignSchema } from '@/lib/validation';
import { assertTransition, FSM, AgreementStatus } from '@/lib/fsm';
import { hashAgreementSnapshot } from '@/lib/crypto';

export async function createAgreementAction(formData: FormData | Record<string, unknown>) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const raw =
      formData instanceof FormData
        ? {
            project_id: formData.get('project_id'),
            client_id: formData.get('client_id'),
            title: formData.get('title'),
            scope_markdown: formData.get('scope_markdown'),
            terms_markdown: formData.get('terms_markdown') || '',
            total_value: formData.get('total_value') || 0,
            currency: formData.get('currency') || workspace.default_currency,
          }
        : formData;

    const parsed = agreementCreateSchema.parse(raw);

    const { data, error } = await supabase
      .from('agreements')
      .insert({
        workspace_id: workspace.id,
        ...parsed,
        status: 'draft',
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/projects/${parsed.project_id}`);
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to create agreement' };
  }
}

export async function sendAgreementAction(agreementId: string) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { data: current } = await supabase
      .from('agreements')
      .select('id, project_id, status')
      .eq('id', agreementId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!current) return { ok: false, error: 'Agreement not found' };
    assertTransition('Agreement', FSM.agreement, current.status as AgreementStatus, 'sent');

    const { error } = await supabase
      .from('agreements')
      .update({ status: 'sent' })
      .eq('id', agreementId)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath(`/projects/${current.project_id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to send agreement' };
  }
}

export async function signAgreementAction(input: {
  id: string;
  signed_by_name: string;
  signed_by_email: string;
}) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const parsed = agreementSignSchema.parse(input);

    const { data: current } = await supabase
      .from('agreements')
      .select('*')
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!current) return { ok: false, error: 'Agreement not found' };
    assertTransition('Agreement', FSM.agreement, current.status as AgreementStatus, 'signed');

    const snapshotHash = hashAgreementSnapshot({
      agreementId: current.id,
      title: current.title,
      scopeMarkdown: current.scope_markdown,
      termsMarkdown: current.terms_markdown,
      totalValue: Number(current.total_value),
      currency: current.currency,
      signedByName: parsed.signed_by_name,
      signedByEmail: parsed.signed_by_email,
    });

    const { error } = await supabase
      .from('agreements')
      .update({
        status: 'signed',
        snapshot_hash: snapshotHash,
        signed_by_name: parsed.signed_by_name,
        signed_by_email: parsed.signed_by_email,
        signed_at: new Date().toISOString(),
      })
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/projects/${current.project_id}`);
    return { ok: true, snapshotHash };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to sign agreement' };
  }
}

