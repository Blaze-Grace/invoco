'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Save,
  Printer,
  Send,
  Copy,
  Check,
  CreditCard,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import { useInvoiceStudioStore } from '@/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PaymentMethod, formatCurrency } from '@/types/database';

export function InvoiceActions() {
  const router = useRouter();
  const {
    selectedClient,
    currency,
    totalAmount,
    invoiceNumber,
    reset,
  } = useInvoiceStudioStore();

  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Email modal state
  const [emailTo, setEmailTo] = useState(selectedClient?.contact_email || 'client@company.com');
  const [emailSubject, setEmailSubject] = useState(`Invoice ${invoiceNumber || 'INV-2026-0044'} from Apex Studio`);
  const [emailSent, setEmailSent] = useState(false);

  // Payment modal state
  const [paymentAmount, setPaymentAmount] = useState(totalAmount || 1000);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wire_transfer');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentRecorded, setPaymentRecorded] = useState(false);

  const handleSaveDraft = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      router.push('/invoices');
    }, 800);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    const dummyHash = 'hash_live_preview_99182';
    const link = `${window.location.origin}/pay/${dummyHash}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailSent(true);
    setTimeout(() => {
      setEmailSent(false);
      setShowEmailModal(false);
      router.push('/invoices');
    }, 1500);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentRecorded(true);
    setTimeout(() => {
      setPaymentRecorded(false);
      setShowPaymentModal(false);
    }, 1500);
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-white/95 backdrop-blur-2xl shadow-lg">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSaveDraft}
            disabled={saving}
            className="text-xs font-semibold bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <Save className="w-3.5 h-3.5 mr-1 text-slate-500" />
            {saving ? 'Saving...' : 'Save Draft'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handlePrint}
            className="text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <Printer className="w-3.5 h-3.5 mr-1 text-slate-500" />
            Print / PDF
          </Button>

          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:text-indigo-600 hover:border-indigo-300 shadow-xs transition-colors"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-600 font-mono font-semibold">Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-indigo-600" />
                <span>Copy Public Link</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPaymentModal(true)}
            className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-300"
          >
            <DollarSign className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Record Payment
          </Button>

          <Button
            size="sm"
            onClick={() => setShowEmailModal(true)}
            className="text-xs font-semibold shadow-md shadow-indigo-600/20"
          >
            <Send className="w-3.5 h-3.5 mr-1.5" />
            Dispatch via Email
          </Button>
        </div>
      </div>

      {/* Email Dispatch Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-4 h-4 text-indigo-600" />
              Dispatch Invoice via Resend
            </h3>

            {emailSent ? (
              <div className="py-6 text-center space-y-2">
                <Check className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-900">Invoice Dispatched!</h4>
                <p className="text-slate-500">Delivered directly to {emailTo} with PDF attachment and instant pay link.</p>
              </div>
            ) : (
              <form onSubmit={handleSendEmail} className="space-y-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Recipient Email *</label>
                  <Input
                    type="email"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    required
                    className="bg-white border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Subject Line</label>
                  <Input
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    required
                    className="bg-white border-slate-200 text-slate-900"
                  />
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 text-[11px] leading-relaxed">
                  Includes formatted invoice preview, downloadable PDF, and 1-click settlement portal.
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setShowEmailModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Dispatch Now →
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              Record Client Settlement
            </h3>

            {paymentRecorded ? (
              <div className="py-6 text-center space-y-2">
                <Check className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-900">Settlement Logged!</h4>
                <p className="text-slate-500">PostgreSQL triggers automatically recalculated balance due and client lifetime value.</p>
              </div>
            ) : (
              <form onSubmit={handleRecordPayment} className="space-y-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Settlement Amount ({currency}) *</label>
                  <Input
                    type="number"
                    step="any"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                    required
                    className="font-mono bg-white border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Settlement Channel</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full h-10 rounded-lg bg-white border border-slate-200 px-3 text-slate-800 shadow-xs focus:border-indigo-500"
                  >
                    <option value="wire_transfer">Bank Wire / ACH</option>
                    <option value="upi">UPI / IMPS (India)</option>
                    <option value="stripe">Stripe Auto-Debit</option>
                    <option value="wise">Wise Multi-Currency</option>
                    <option value="razorpay">Razorpay</option>
                    <option value="crypto">USDC / Crypto</option>
                    <option value="manual">Manual Check / Cash</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Transaction Reference / UTR Number</label>
                  <Input
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. HDFC982341 or ch_stripe_9921"
                    className="bg-white border-slate-200 text-slate-900"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setShowPaymentModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="success">
                    Record Settlement
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
