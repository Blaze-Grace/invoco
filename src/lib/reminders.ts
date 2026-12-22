import 'server-only';
import { createAdminClient, isSupabaseConfigured } from './supabase/admin';
import { dispatchNotification } from './notifications';
import { formatMoney } from './money';

export type ReminderStage = 'T_MINUS_3' | 'T_ZERO' | 'T_PLUS_3' | 'T_PLUS_7' | 'T_PLUS_14';

export function resolveReminderStage(dueDateStr: string, today = new Date()): ReminderStage | null {
  const due = new Date(`${dueDateStr}T00:00:00Z`);
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const diffDays = Math.round((todayUtc.getTime() - due.getTime()) / 86400_000);

  // diffDays = today - dueDate
  if (diffDays === -3) return 'T_MINUS_3';
  if (diffDays === 0) return 'T_ZERO';
  if (diffDays === 3) return 'T_PLUS_3';
  if (diffDays === 7) return 'T_PLUS_7';
  if (diffDays >= 14) return 'T_PLUS_14';
  return null;
}

export function renderReminderTemplate(
  template: string,
  vars: { invoiceNumber: string; amount: string; dueDate: string }
): string {
  return template
    .replaceAll('{{invoice_number}}', vars.invoiceNumber)
    .replaceAll('{{amount}}', vars.amount)
    .replaceAll('{{due_date}}', vars.dueDate);
}

export async function processDailyReminders() {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      mode: 'unconfigured',
      markedOverdue: 0,
      dispatched: 0,
      skipped: 0,
    };
  }

  const admin = createAdminClient();
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Auto-flag overdue invoices
  const { data: newlyOverdue } = await admin
    .from('invoices')
    .update({ status: 'overdue' })
    .in('status', ['sent', 'viewed', 'partially_paid'])
    .lt('due_date', todayStr)
    .gt('balance_due', 0)
    .select('id');

  // 2. Fetch open invoices with client & workspace info
  const { data: openInvoices, error } = await admin
    .from('invoices')
    .select(`
      id, workspace_id, invoice_number, due_date, balance_due, currency, status,
      client:clients ( id, company_name, contact_name, contact_email ),
      workspace:workspaces ( id, brand_name, discord_webhook_url, reminder_templates_json )
    `)
    .in('status', ['sent', 'viewed', 'partially_paid', 'overdue'])
    .gt('balance_due', 0);

  if (error) {
    throw new Error(`Failed to fetch open invoices: ${error.message}`);
  }

  let dispatched = 0;
  let skipped = 0;

  for (const inv of openInvoices ?? []) {
    const stage = resolveReminderStage(inv.due_date);
    if (!stage) {
      skipped++;
      continue;
    }

    // Check idempotency via reminder_logs
    const { data: existingLog } = await admin
      .from('reminder_logs')
      .select('id')
      .eq('invoice_id', inv.id)
      .eq('stage', stage)
      .maybeSingle();

    if (existingLog) {
      skipped++;
      continue;
    }

    const client = Array.isArray(inv.client) ? inv.client[0] : inv.client;
    const workspace = Array.isArray(inv.workspace) ? inv.workspace[0] : inv.workspace;

    if (!client || !workspace) {
      skipped++;
      continue;
    }

    const templates = (workspace.reminder_templates_json || {}) as Record<string, string>;
    const rawTemplate =
      templates[stage] ||
      'Reminder: Invoice {{invoice_number}} for {{amount}} (due {{due_date}}) is awaiting settlement.';

    const amountFormatted = formatMoney(Number(inv.balance_due), inv.currency);
    const message = renderReminderTemplate(rawTemplate, {
      invoiceNumber: inv.invoice_number,
      amount: amountFormatted,
      dueDate: inv.due_date,
    });

    const result = await dispatchNotification({
      recipientEmail: client.contact_email,
      recipientName: client.contact_name,
      companyName: client.company_name,
      subject: `[${workspace.brand_name}] Payment Reminder: ${inv.invoice_number}`,
      message,
      invoiceNumber: inv.invoice_number,
      amountDue: Number(inv.balance_due),
      currency: inv.currency,
      dueDate: inv.due_date,
      discordWebhookUrl: workspace.discord_webhook_url,
    });

    await admin.from('reminder_logs').insert({
      workspace_id: inv.workspace_id,
      invoice_id: inv.id,
      stage,
      channel: result.channel,
      recipient_email: client.contact_email,
      message_preview: message,
    });

    await admin
      .from('invoices')
      .update({
        last_reminder_stage: stage,
        last_reminded_at: new Date().toISOString(),
      })
      .eq('id', inv.id);

    dispatched++;
  }

  return {
    ok: true,
    mode: 'live',
    markedOverdue: newlyOverdue?.length ?? 0,
    dispatched,
    skipped,
  };
}

