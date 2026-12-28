import 'server-only';
import { cache } from 'react';
import { getAuthenticatedContext } from './workspace-context';
import { createAdminClient, isSupabaseConfigured } from './supabase/admin';
import { hashPortalToken, isTokenExpired } from './tokens';

const DEFAULT_WORKSPACE_TEMPLATE = {
  id: '00000000-0000-0000-0000-000000000000',
  owner_id: '00000000-0000-0000-0000-000000000000',
  name: 'My Studio',
  brand_name: 'InvoCo Workspace',
  contact_email: '',
  contact_phone: '',
  website_url: '',
  address_text: '',
  logo_path: null as string | null,
  document_display: {
    show_email: true,
    show_phone: true,
    show_website: true,
    show_address: true,
    show_tax_id: true,
  },
  branding: {
    theme_mode: 'light',
    accent_color: '#4F46E5',
    secondary_color: '#2563EB',
    font_style: 'clean',
  },
  notification_prefs: {
    email_invoice_paid: true,
    email_agreement_signed: true,
    email_change_request: true,
    email_payment_proof: true,
    discord_alerts: true,
  },
  default_currency: 'USD',
  tax_label: 'Tax',
  default_tax_rate: 0,
  gst_number: '',
  invoice_prefix: 'INV-',
  next_invoice_number: 1001,
  discord_webhook_url: '',
  bank_details_json: {} as Record<string, string>,
  payment_methods_json: {} as Record<string, string>,
  reminder_templates_json: {
    T_MINUS_3: 'Friendly heads-up: Invoice {{invoice_number}} for {{amount}} is due in 3 days ({{due_date}}).',
    T_ZERO: 'Invoice {{invoice_number}} for {{amount}} is due today ({{due_date}}).',
    T_PLUS_3: 'Reminder: Invoice {{invoice_number}} ({{amount}}) is 3 days past due.',
    T_PLUS_7: 'Second notice: Invoice {{invoice_number}} ({{amount}}) is 7 days overdue.',
    T_PLUS_14: 'Urgent: Invoice {{invoice_number}} ({{amount}}) is 14 days overdue.',
  },
};

export const getShellData = cache(async () => {
  const ctx = await getAuthenticatedContext();

  if (!ctx.configured || !ctx.supabase || !ctx.workspace) {
    return {
      brandName: DEFAULT_WORKSPACE_TEMPLATE.brand_name,
      allWorkspaces: [{ id: DEFAULT_WORKSPACE_TEMPLATE.id, brand_name: DEFAULT_WORKSPACE_TEMPLATE.brand_name }],
      userEmail: null as string | null,
      userName: null as string | null,
      isLiveAuth: false,
      quickJumpClients: [] as { id: string; company_name: string }[],
      quickJumpProjects: [] as { id: string; name: string }[],
      quickJumpInvoices: [] as { id: string; invoice_number: string }[],
    };
  }

  const { supabase, workspace, user } = ctx;
  const [wsRes, cliRes, projRes, invRes] = await Promise.all([
    supabase.from('workspaces').select('id, brand_name').eq('owner_id', user!.id),
    supabase.from('clients').select('id, company_name').eq('workspace_id', workspace.id).limit(50),
    supabase.from('projects').select('id, name').eq('workspace_id', workspace.id).limit(50),
    supabase.from('invoices').select('id, invoice_number').eq('workspace_id', workspace.id).limit(50),
  ]);

  return {
    brandName: workspace.brand_name,
    allWorkspaces: (wsRes.data?.length
      ? wsRes.data
      : [{ id: workspace.id, brand_name: workspace.brand_name }]) as { id: string; brand_name: string }[],
    userEmail: user?.email ?? null,
    userName: (user?.user_metadata?.full_name as string) ?? null,
    isLiveAuth: true,
    quickJumpClients: cliRes.data ?? [],
    quickJumpProjects: projRes.data ?? [],
    quickJumpInvoices: invRes.data ?? [],
  };
});

export const getWorkspaceData = cache(async () => {
  const ctx = await getAuthenticatedContext();

  if (!ctx.configured || !ctx.supabase || !ctx.workspace) {
    return {
      mode: 'unconfigured' as const,
      workspace: DEFAULT_WORKSPACE_TEMPLATE,
      allWorkspaces: [DEFAULT_WORKSPACE_TEMPLATE],
      members: [] as any[],
      clients: [] as any[],
      projects: [] as any[],
      milestones: [] as any[],
      agreements: [] as any[],
      changeRequests: [] as any[],
      approvals: [] as any[],
      invoices: [] as any[],
      lineItems: [] as any[],
      payments: [] as any[],
      documents: [] as any[],
    };
  }

  const { supabase, workspace } = ctx;
  const [
    allWsRes,
    membersRes,
    clientsRes,
    projectsRes,
    milestonesRes,
    agreementsRes,
    crRes,
    approvalsRes,
    invoicesRes,
    lineItemsRes,
    paymentsRes,
    docsRes,
  ] = await Promise.all([
    supabase.from('workspaces').select('*').eq('owner_id', ctx.user!.id),
    supabase.from('workspace_members').select('*').eq('workspace_id', workspace.id),
    supabase.from('clients').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
    supabase.from('projects').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
    supabase.from('milestones').select('*').eq('workspace_id', workspace.id).order('sort_order', { ascending: true }),
    supabase.from('agreements').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
    supabase.from('change_requests').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
    supabase.from('approvals').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
    supabase.from('invoices').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
    supabase.from('invoice_line_items').select('*').eq('workspace_id', workspace.id).order('sort_order', { ascending: true }),
    supabase.from('payments').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
    supabase.from('documents').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: false }),
  ]);

  const enrichedWorkspace = {
    ...DEFAULT_WORKSPACE_TEMPLATE,
    ...workspace,
    document_display: (workspace as any).document_display ?? DEFAULT_WORKSPACE_TEMPLATE.document_display,
    branding: (workspace as any).branding ?? DEFAULT_WORKSPACE_TEMPLATE.branding,
    notification_prefs: (workspace as any).notification_prefs ?? DEFAULT_WORKSPACE_TEMPLATE.notification_prefs,
  };

  return {
    mode: 'live' as const,
    workspace: enrichedWorkspace,
    allWorkspaces: (allWsRes.data?.length ? allWsRes.data : [enrichedWorkspace]) as any[],
    members: membersRes.data ?? [],
    clients: clientsRes.data ?? [],
    projects: projectsRes.data ?? [],
    milestones: milestonesRes.data ?? [],
    agreements: agreementsRes.data ?? [],
    changeRequests: crRes.data ?? [],
    approvals: approvalsRes.data ?? [],
    invoices: invoicesRes.data ?? [],
    lineItems: lineItemsRes.data ?? [],
    payments: paymentsRes.data ?? [],
    documents: docsRes.data ?? [],
  };
});

export async function getPortalDataByToken(rawToken: string) {
  if (!isSupabaseConfigured()) {
    return { mode: 'unconfigured' as const, valid: false as const };
  }

  const admin = createAdminClient();
  const tokenHash = hashPortalToken(rawToken);
  const { data: client } = await admin
    .from('clients')
    .select('*')
    .eq('portal_token_hash', tokenHash)
    .maybeSingle();

  if (!client || isTokenExpired(client.portal_token_expires_at)) {
    return { mode: 'live' as const, valid: false as const };
  }

  const [wsRes, projRes, agrRes, crRes, appRes, invRes, docRes] = await Promise.all([
    admin.from('workspaces').select('*').eq('id', client.workspace_id).single(),
    admin.from('projects').select('*').eq('client_id', client.id),
    admin.from('agreements').select('*').eq('client_id', client.id),
    admin.from('change_requests').select('*').eq('client_id', client.id),
    admin.from('approvals').select('*').eq('client_id', client.id),
    admin.from('invoices').select('*').eq('client_id', client.id),
    admin.from('documents').select('*').eq('client_id', client.id).eq('visible_in_portal', true),
  ]);

  const projectIds = (projRes.data ?? []).map((p) => p.id);
  const msRes = projectIds.length
    ? await admin.from('milestones').select('*').in('project_id', projectIds).order('sort_order')
    : { data: [] };

  return {
    mode: 'live' as const,
    valid: true as const,
    workspace: wsRes.data,
    client,
    projects: projRes.data ?? [],
    milestones: msRes.data ?? [],
    agreements: agrRes.data ?? [],
    changeRequests: crRes.data ?? [],
    approvals: appRes.data ?? [],
    invoices: invRes.data ?? [],
    documents: docRes.data ?? [],
  };
}

export async function getChangeRequestDetail(id: string) {
  const data = await getWorkspaceData();
  const cr = data.changeRequests.find((c: any) => c.id === id);
  if (!cr) return null;

  const project = data.projects.find((p: any) => p.id === cr.project_id) ?? null;
  const client = data.clients.find((c: any) => c.id === cr.client_id) ?? null;
  const projectAgreements = data.agreements.filter((a: any) => a.project_id === cr.project_id);
  const linkedAgreement =
    (cr.agreement_id && projectAgreements.find((a: any) => a.id === cr.agreement_id)) ||
    projectAgreements.find((a: any) => a.status === 'signed') ||
    projectAgreements.find((a: any) => a.status === 'sent') ||
    projectAgreements[0] ||
    null;

  const milestones = data.milestones.filter((m: any) => m.project_id === cr.project_id);
  const attachments = data.documents.filter(
    (d: any) => d.project_id === cr.project_id && d.visible_in_portal
  );

  return {
    mode: data.mode,
    workspace: data.workspace,
    changeRequest: cr,
    project,
    client,
    previousContract: cr.previous_contract_snapshot || linkedAgreement,
    milestones,
    attachments,
  };
}

export async function getChangeOrderByToken(rawToken: string) {
  if (!isSupabaseConfigured()) {
    return { mode: 'unconfigured' as const, valid: false as const };
  }

  const admin = createAdminClient();
  const tokenHash = hashPortalToken(rawToken);
  const { data: cr } = await admin
    .from('change_requests')
    .select('*')
    .eq('public_token_hash', tokenHash)
    .maybeSingle();

  if (!cr || isTokenExpired(cr.token_expires_at)) {
    return { mode: 'live' as const, valid: false as const };
  }

  const [wsRes, projRes, clientRes, agrRes, msRes, docRes] = await Promise.all([
    admin.from('workspaces').select('*').eq('id', cr.workspace_id).single(),
    admin.from('projects').select('*').eq('id', cr.project_id).single(),
    admin.from('clients').select('*').eq('id', cr.client_id).single(),
    admin
      .from('agreements')
      .select('*')
      .eq('project_id', cr.project_id)
      .order('created_at', { ascending: false }),
    admin
      .from('milestones')
      .select('*')
      .eq('project_id', cr.project_id)
      .order('sort_order', { ascending: true }),
    admin
      .from('documents')
      .select('*')
      .eq('project_id', cr.project_id)
      .eq('visible_in_portal', true)
      .order('created_at', { ascending: false }),
  ]);

  const agreements = agrRes.data ?? [];
  const linkedAgreement =
    (cr.agreement_id && agreements.find((a: any) => a.id === cr.agreement_id)) ||
    agreements.find((a: any) => a.status === 'signed') ||
    agreements.find((a: any) => a.status === 'sent') ||
    agreements[0] ||
    null;

  const attachments = await Promise.all(
    (docRes.data ?? []).map(async (doc: any) => {
      let signedUrl: string | null = null;
      if (doc.storage_path) {
        const { data: urlData } = await admin.storage
          .from('invoco-documents')
          .createSignedUrl(doc.storage_path, 300);
        signedUrl = urlData?.signedUrl ?? null;
      }
      return { ...doc, signed_url: signedUrl };
    })
  );

  return {
    mode: 'live' as const,
    valid: true as const,
    workspace: wsRes.data,
    changeRequest: cr,
    project: projRes.data,
    client: clientRes.data,
    previousContract: cr.previous_contract_snapshot || linkedAgreement,
    milestones: msRes.data ?? [],
    attachments,
  };
}
