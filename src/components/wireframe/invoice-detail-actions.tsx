'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Ban, CheckCircle2, Copy, Trash2 } from 'lucide-react';
import { updateInvoiceStatusAction, deleteDraftInvoiceAction } from '@/actions/invoices';
import { recordPaymentAction } from '@/actions/payments';
import { duplicateInvoiceAction } from '@/actions/polish';
import { InvoiceStatus } from '@/lib/fsm';
import { formatMoney } from '@/lib/money';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { CopyButton } from '@/components/ui/copy-button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { UpiQrCard } from '@/components/invoices/upi-qr-card';

const REMINDER_STAGES = [
  { key: 'T_MINUS_3', label: 'T-3' },
  { key: 'T_ZERO', label: 'T+0' },
  { key: 'T_PLUS_3', label: 'T+3' },
  { key: 'T_PLUS_7', label: 'T+7' },
  { key: 'T_PLUS_14', label: 'T+14' },
];

export function InvoiceDetailActions({
  invoiceId,
  invoiceNumber,
  clientName = 'Client',
  clientEmail = '',
  clientPhone = '',
  brandName = 'ACROSS / Discord Studio',
  upiId = '',
  currentStatus,
  balanceDue,
  currency,
  dueDate = '',
  lastReminderStage,
}: {
  invoiceId: string;
  invoiceNumber?: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string | null;
  brandName?: string;
  upiId?: string;
  currentStatus: InvoiceStatus;
  balanceDue: number;
  currency: string;
  dueDate?: string;
  lastReminderStage?: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function handleDeleteDraft() {
    setLoading(true);
    const res = await deleteDraftInvoiceAction(invoiceId);
    setLoading(false);
    setDeleteOpen(false);
    if (!res.ok) {
      toast({ title: 'Delete failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: 'Draft invoice deleted', tone: 'success' });
      router.push('/invoices');
    }
  }

  async function handleStatus(status: InvoiceStatus) {
    setLoading(true);
    const res = await updateInvoiceStatusAction({ id: invoiceId, status });
    setLoading(false);
    setVoidOpen(false);
    if (!res.ok) {
      toast({ title: 'Status update failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: `Invoice marked ${status}`, tone: 'success' });
      router.refresh();
    }
  }

  async function handleDuplicate() {
    setLoading(true);
    const res = await duplicateInvoiceAction(invoiceId);
    setLoading(false);
    if (!res.ok) {
      toast({ title: 'Duplicate failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: `Cloned to ${res.invoiceNumber}`, tone: 'success' });
      router.push(`/invoices/${res.id}`);
    }
  }

  async function handleRecordPayment(formData: FormData) {
    setLoading(true);
    const res = await recordPaymentAction(formData);
    setLoading(false);
    if (!res.ok) {
      toast({ title: 'Payment error', description: res.error, tone: 'error' });
    } else {
      toast({ title: 'Payment recorded & verified', tone: 'success' });
      router.refresh();
    }
  }

  const amtStr = formatMoney(balanceDue, currency);
  const invStr = invoiceNumber || 'Invoice';
  const phoneDigits = (clientPhone || '').replace(/[^\d]/g, '');

  const templates = [
    {
      tone: 'Polite',
      text: `Hi ${clientName}, quick friendly reminder regarding ${invStr} for ${amtStr} (due ${dueDate}). Let us know if you need anything!`,
    },
    {
      tone: 'Firm',
      text: `Hi ${clientName}, ${invStr} for ${amtStr} is past due (${dueDate}). Please share the payment reference or expected settlement date.`,
    },
    {
      tone: 'Final',
      text: `Urgent notice: ${invStr} (${amtStr}) remains unpaid past due (${dueDate}). Please settle immediately to avoid pause on deliverables.`,
    },
  ];

  const activeStageIndex = REMINDER_STAGES.findIndex((s) => s.key === lastReminderStage);

  return (
    <div className="space-y-5">
      {/* Status, Share & Duplicate Actions */}
      <div className="flex flex-wrap gap-2">
        {currentStatus === 'draft' && (
          <Button size="sm" loading={loading} onClick={() => handleStatus('sent')}>
            <Send className="w-3.5 h-3.5" />
            Mark as Sent
          </Button>
        )}
        <CopyButton
          value={
            typeof window !== 'undefined'
              ? `${window.location.origin}/invoices/${invoiceId}/print`
              : `/invoices/${invoiceId}/print`
          }
          label="Copy Share Link"
        />
        <Button size="sm" variant="secondary" loading={loading} onClick={handleDuplicate}>
          <Copy className="w-3.5 h-3.5" />
          Duplicate Invoice
        </Button>
        {currentStatus === 'draft' && (
          <Button size="sm" variant="danger" loading={loading} onClick={() => setDeleteOpen(true)}>
            <Trash2 className="w-3.5 h-3.5" />
            Delete Draft
          </Button>
        )}
        {['sent', 'viewed', 'partially_paid', 'overdue'].includes(currentStatus) && (
          <Button size="sm" variant="danger" loading={loading} onClick={() => setVoidOpen(true)}>
            <Ban className="w-3.5 h-3.5" />
            Void Invoice
          </Button>
        )}
      </div>

      {/* Dynamic Scan-to-Pay UPI QR for unpaid INR invoices */}
      {currency === 'INR' && balanceDue > 0 && upiId && (
        <UpiQrCard
          upiId={upiId}
          brandName={brandName}
          balanceDue={balanceDue}
          invoiceNumber={invStr}
        />
      )}

      {/* Record Payment */}
      {balanceDue > 0 && currentStatus !== 'void' && (
        <GlassCard className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#111827]">Record a Payment</h3>
          <form action={handleRecordPayment} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input type="hidden" name="invoice_id" value={invoiceId} />
            <input type="hidden" name="currency" value={currency} />
            <input type="hidden" name="auto_verify" value="true" />
            <Input name="amount" type="number" step="0.01" defaultValue={balanceDue} required className="font-mono" />
            <Select name="method" defaultValue="bank_transfer">
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="paypal">PayPal</option>
              <option value="wise">Wise</option>
              <option value="stripe">Stripe</option>
              <option value="crypto">Crypto</option>
            </Select>
            <Input name="reference_number" placeholder="UTR / Reference #" className="font-mono" />
            <Button type="submit" variant="success" loading={loading}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Save Payment
            </Button>
          </form>
        </GlassCard>
      )}

      {/* Payment Reminders */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#111827]">Payment Reminders</h3>
            <p className="text-xs text-[#6B7280]">Send a quick follow-up before or after the due date</p>
          </div>

          <div className="flex items-center gap-2">
            {REMINDER_STAGES.map((st, idx) => {
              const sent = activeStageIndex >= idx && activeStageIndex !== -1;
              return (
                <div
                  key={st.key}
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] border ${
                    sent
                      ? 'bg-emerald-400/10 text-emerald-700 border-emerald-400/25'
                      : 'bg-[#F7F8FA] text-slate-400 border-slate-200'
                  }`}
                >
                  {st.label}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {templates.map((tpl) => {
            const discordMd = `**${invStr}** — \`${amtStr}\`\n${tpl.text}`;
            return (
              <GlassCard key={tpl.tone} variant="inset" className="p-3.5 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono uppercase text-slate-900">{tpl.tone}</span>
                  <p className="text-xs text-slate-600 leading-relaxed">{tpl.text}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <CopyButton value={tpl.text} label="Text" />
                  <CopyButton value={discordMd} label="Discord DM" toastMessage="Discord DM copied" />
                  {clientEmail && (
                    <a
                      href={`mailto:${encodeURIComponent(clientEmail)}?subject=${encodeURIComponent(
                        `Reminder: ${invStr}`
                      )}&body=${encodeURIComponent(tpl.text)}`}
                      className="text-[11px] font-mono text-slate-900 hover:underline"
                    >
                      mailto:
                    </a>
                  )}
                  {phoneDigits.length >= 8 && (
                    <a
                      href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(tpl.text)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-mono text-emerald-400 hover:underline"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      </GlassCard>

      <ConfirmDialog
        open={voidOpen}
        onClose={() => setVoidOpen(false)}
        onConfirm={() => handleStatus('void')}
        title={`Void ${invStr}?`}
        description="Voiding an invoice marks it permanently void and removes it from unpaid invoices."
        confirmLabel="Void Invoice"
        variant="danger"
        loading={loading}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteDraft}
        title={`Delete draft ${invStr}?`}
        description="This permanently deletes the draft invoice and its line items."
        confirmLabel="Delete Draft"
        variant="danger"
        loading={loading}
      />
    </div>
  );
}
