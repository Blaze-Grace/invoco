export interface ActivityEvent {
  id: string;
  type: 'invoice_paid' | 'invoice_sent' | 'payment' | 'agreement_signed' | 'approval' | 'change_request';
  title: string;
  subtitle: string;
  timestamp: string;
  href: string;
  projectId?: string | null;
}

export function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return isoDate;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(isoDate).toISOString().split('T')[0];
}

export function buildUnifiedActivityTimeline(data: {
  invoices: any[];
  payments: any[];
  agreements: any[];
  approvals: any[];
  changeRequests: any[];
}): ActivityEvent[] {
  const events: ActivityEvent[] = [];

  for (const inv of data.invoices) {
    if (inv.paid_at) {
      events.push({
        id: `inv_paid_${inv.id}`,
        type: 'invoice_paid',
        title: `Invoice ${inv.invoice_number} settled`,
        subtitle: `${inv.currency} ${Number(inv.total_amount).toFixed(2)}`,
        timestamp: inv.paid_at,
        href: `/invoices/${inv.id}`,
        projectId: inv.project_id,
      });
    } else if (inv.status !== 'draft' && inv.issue_date) {
      events.push({
        id: `inv_sent_${inv.id}`,
        type: 'invoice_sent',
        title: `Invoice ${inv.invoice_number} issued`,
        subtitle: `Due ${inv.due_date}`,
        timestamp: `${inv.issue_date}T09:00:00Z`,
        href: `/invoices/${inv.id}`,
        projectId: inv.project_id,
      });
    }
  }

  for (const pay of data.payments) {
    events.push({
      id: `pay_${pay.id}`,
      type: 'payment',
      title: `Payment ${pay.status === 'verified' ? 'verified' : 'logged'}`,
      subtitle: `${pay.method.toUpperCase()} · ${pay.currency} ${Number(pay.amount).toFixed(2)}`,
      timestamp: pay.paid_at || pay.created_at || new Date().toISOString(),
      href: '/payments',
    });
  }

  for (const agr of data.agreements) {
    if (agr.signed_at) {
      events.push({
        id: `agr_${agr.id}`,
        type: 'agreement_signed',
        title: `Agreement signed: ${agr.title}`,
        subtitle: `Signed by ${agr.signed_by_name || 'Client'}`,
        timestamp: agr.signed_at,
        href: `/projects/${agr.project_id}`,
        projectId: agr.project_id,
      });
    }
  }

  for (const app of data.approvals) {
    if (app.reviewed_at) {
      events.push({
        id: `app_${app.id}`,
        type: 'approval',
        title: `Deliverable ${app.status}: ${app.title}`,
        subtitle: `Reviewed by ${app.reviewed_by || 'Client'}`,
        timestamp: app.reviewed_at,
        href: `/projects/${app.project_id}`,
        projectId: app.project_id,
      });
    }
  }

  for (const cr of data.changeRequests) {
    if (cr.approved_at || cr.status === 'approved') {
      events.push({
        id: `cr_app_${cr.id}`,
        type: 'change_request',
        title: `CR Approved: ${cr.title}`,
        subtitle: `Signed by ${cr.signed_by_name || cr.approved_by || 'Client'} · ${cr.currency} ${Number(cr.impact_amount).toFixed(2)}`,
        timestamp: cr.approved_at || cr.updated_at || new Date().toISOString(),
        href: `/change-requests/${cr.id}`,
        projectId: cr.project_id,
      });
    } else if (cr.status === 'rejected') {
      events.push({
        id: `cr_dec_${cr.id}`,
        type: 'change_request',
        title: `CR Declined: ${cr.title}`,
        subtitle: cr.client_decision_note || 'Declined by client',
        timestamp: cr.updated_at || cr.created_at || new Date().toISOString(),
        href: `/change-requests/${cr.id}`,
        projectId: cr.project_id,
      });
    }

    const notes = Array.isArray(cr.client_notes) ? cr.client_notes : [];
    for (const note of notes) {
      if (note.author_role === 'client') {
        events.push({
          id: `cr_note_${cr.id}_${note.id}`,
          type: 'change_request',
          title: `Client Note on ${cr.change_number || cr.title}`,
          subtitle: `${note.author_name || 'Client'}: "${String(note.body || '').slice(0, 60)}"`,
          timestamp: note.created_at || new Date().toISOString(),
          href: `/change-requests/${cr.id}`,
          projectId: cr.project_id,
        });
      }
    }
  }

  return events
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 12);
}

