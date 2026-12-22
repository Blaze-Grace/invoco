'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Printer,
  ShieldCheck,
  CreditCard,
  QrCode,
  Copy,
  Check,
  CheckCircle2,
  ExternalLink,
  Download,
  Building,
} from 'lucide-react';
import {
  MOCK_INVOICES,
  MOCK_CLIENTS,
  MOCK_LINE_ITEMS,
  MOCK_WORKSPACE,
} from '@/lib/mock-data';
import { formatCurrency, INVOICE_STATUS_CONFIG } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

function PublicInvoicePayContent() {
  const params = useParams();
  const hash = (params?.hash as string) || MOCK_INVOICES[0].public_share_hash;
  const invoice = MOCK_INVOICES.find((i) => i.public_share_hash === hash) || MOCK_INVOICES[0];
  const client = MOCK_CLIENTS.find((c) => c.id === invoice.client_id) || MOCK_CLIENTS[0];
  const lineItems = MOCK_LINE_ITEMS.filter((li) => li.invoice_id === invoice.id);

  const [copiedBank, setCopiedBank] = useState(false);
  const [paymentDone, setPaymentDone] = useState(invoice.status === 'paid');

  const handleCopyBank = () => {
    const text = `A/C: ${MOCK_WORKSPACE.bank_details_json.account_number}, IFSC/Routing: ${MOCK_WORKSPACE.bank_details_json.routing_number || MOCK_WORKSPACE.bank_details_json.ifsc_code}`;
    navigator.clipboard.writeText(text);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2500);
  };

  const handleSimulatePayment = () => {
    setPaymentDone(true);
  };

  const statusConfig = INVOICE_STATUS_CONFIG[paymentDone ? 'paid' : invoice.status];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-8 lg:p-12 selection:bg-indigo-500/20">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-mono text-slate-600 font-medium">
              Official Secure Invoice · Apex Studio Digital LLC
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="text-xs bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
            >
              <Printer className="w-3.5 h-3.5 mr-1 text-slate-500" /> Print / PDF
            </Button>
          </div>
        </div>

        {/* Payment Confirmation Banner if paid */}
        {paymentDone && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between text-xs animate-in fade-in font-medium">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <span className="font-bold block">Invoice Settled in Full</span>
                <span className="text-slate-600">
                  Payment has been confirmed and logged in agency receivables ledger.
                </span>
              </div>
            </div>
            <span className="font-mono text-emerald-700 font-bold">$0.00 Balance Due</span>
          </div>
        )}

        {/* Invoice Printable Sheet */}
        <Card className="p-8 sm:p-12 bg-white border-slate-200 shadow-xl rounded-2xl">
          {/* Header */}
          <div className="flex items-start justify-between pb-8 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white text-sm shadow-md">
                  AP
                </div>
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                  {MOCK_WORKSPACE.agency_name}
                </h1>
              </div>

              <div className="text-xs text-slate-600 space-y-0.5 font-sans leading-relaxed">
                <p>{MOCK_WORKSPACE.address_json.line1}</p>
                <p>{MOCK_WORKSPACE.address_json.city}, {MOCK_WORKSPACE.address_json.state} {MOCK_WORKSPACE.address_json.postal_code}</p>
                <p className="font-mono text-slate-700 font-medium">{MOCK_WORKSPACE.tax_id_label}: {MOCK_WORKSPACE.tax_id_value}</p>
              </div>
            </div>

            <div className="text-right space-y-1">
              <span className="text-2xl font-black font-mono tracking-tight text-indigo-600 block uppercase">
                INVOICE
              </span>
              <div className="font-mono font-bold text-xs text-slate-900">
                {invoice.invoice_number}
              </div>
              <div className="text-xs font-mono space-y-0.5 pt-2 text-slate-500">
                <p>Date Issued: <strong className="text-slate-800">{invoice.issue_date}</strong></p>
                <p>Due Date: <strong className="text-amber-600">{invoice.due_date}</strong></p>
              </div>
              <div className="pt-2">
                <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold ${statusConfig.bgClass}`}>
                  {statusConfig.label}
                </span>
              </div>
            </div>
          </div>

          {/* Client Details */}
          <div className="py-6 border-b border-slate-100 grid grid-cols-2 gap-6 text-xs">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block mb-1 font-semibold">
                BILLED TO:
              </span>
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-slate-900">{client.company_name}</h2>
                <p className="text-slate-600">{client.contact_name} ({client.contact_email})</p>
                <p className="text-slate-600">{client.country}</p>
                {client.tax_number && (
                  <p className="font-mono text-slate-700 pt-0.5">GST/Tax: {client.tax_number}</p>
                )}
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block mb-1 font-semibold">
                TOTAL DUE:
              </span>
              <div className="text-3xl font-extrabold font-mono text-slate-900 tracking-tight">
                {formatCurrency(paymentDone ? 0 : invoice.balance_due, invoice.currency)}
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="py-6 border-b border-slate-100">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-mono text-[10px] uppercase">
                  <th className="pb-3 font-semibold">Description</th>
                  <th className="pb-3 text-center font-semibold">Qty</th>
                  <th className="pb-3 text-right font-semibold">Unit Price</th>
                  <th className="pb-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lineItems.map((item) => (
                  <tr key={item.id} className="py-3">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.description}</div>
                    </td>
                    <td className="py-3 text-center font-mono text-slate-700">{item.quantity}</td>
                    <td className="py-3 text-right font-mono text-slate-700">
                      {formatCurrency(item.unit_price, invoice.currency)}
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-slate-900">
                      {formatCurrency(item.quantity * item.unit_price, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Breakdown */}
          <div className="py-6 flex justify-end">
            <div className="w-64 space-y-2 text-xs font-mono">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="text-slate-900 font-semibold">{formatCurrency(invoice.subtotal, invoice.currency)}</span>
              </div>

              {invoice.discount_amount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount:</span>
                  <span>-{formatCurrency(invoice.discount_amount, invoice.currency)}</span>
                </div>
              )}

              {invoice.is_gst_split ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST ({invoice.cgst_rate}%):</span>
                    <span className="text-slate-900">{formatCurrency(invoice.cgst_amount, invoice.currency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST ({invoice.sgst_rate}%):</span>
                    <span className="text-slate-900">{formatCurrency(invoice.sgst_amount, invoice.currency)}</span>
                  </div>
                </>
              ) : (
                invoice.tax_amount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{invoice.tax_label} ({invoice.tax_rate_percentage}%):</span>
                    <span className="text-slate-900">{formatCurrency(invoice.tax_amount, invoice.currency)}</span>
                  </div>
                )
              )}

              <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-extrabold text-indigo-700">
                <span>TOTAL:</span>
                <span>{formatCurrency(invoice.total_amount, invoice.currency)}</span>
              </div>
            </div>
          </div>

          {/* Payment Instructions & Action Box */}
          <div className="mt-6 p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  Instant Settlement Channels
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose your preferred payment method below.
                </p>
              </div>

              {!paymentDone && (
                <Button
                  onClick={handleSimulatePayment}
                  className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                >
                  <Check className="w-4 h-4 mr-1.5" />
                  Simulate Instant Payment
                </Button>
              )}
            </div>

            {/* Wire & Bank Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1 shadow-xs">
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">WIRE / ACH / RTGS</span>
                <p className="text-slate-800">Bank: {MOCK_WORKSPACE.bank_details_json.bank_name}</p>
                <p className="text-slate-800">Acct Name: {MOCK_WORKSPACE.bank_details_json.account_name}</p>
                <p className="text-indigo-700 font-bold">Acct #: {MOCK_WORKSPACE.bank_details_json.account_number}</p>
                <p className="text-slate-700">IFSC / Routing: {MOCK_WORKSPACE.bank_details_json.routing_number || MOCK_WORKSPACE.bank_details_json.ifsc_code}</p>

                <button
                  onClick={handleCopyBank}
                  className="mt-2 text-[11px] text-slate-600 hover:text-indigo-600 font-medium flex items-center gap-1 transition-colors"
                >
                  {copiedBank ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedBank ? 'Copied' : 'Copy Bank Info'}</span>
                </button>
              </div>

              {invoice.currency === 'INR' ? (
                <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs">
                  <div>
                    <span className="text-[10px] text-emerald-700 font-bold uppercase block">UPI QR INSTANT PAY</span>
                    <p className="text-xs text-slate-800 mt-1 font-bold">{MOCK_WORKSPACE.payment_links_json.upi}</p>
                    <p className="text-[10px] text-slate-500 mt-1">Scan using Google Pay, PhonePe, Paytm, or BHIM</p>
                  </div>
                  <div className="w-16 h-16 bg-slate-50 p-1 rounded-lg text-slate-900 shrink-0 border border-slate-200">
                    <QrCode className="w-full h-full" />
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 shadow-xs">
                  <span className="text-[10px] text-indigo-700 font-bold uppercase block">STRIPE AUTO-CHECKOUT</span>
                  <p className="text-xs text-slate-700">Pay with Visa, MasterCard, Amex, Apple Pay, or Google Pay.</p>
                  <a
                    href={MOCK_WORKSPACE.payment_links_json.stripe}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-bold font-sans"
                  >
                    Launch Stripe Checkout <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function PublicInvoicePayPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-slate-50 p-8 text-xs text-slate-500 font-mono">Loading invoice...</div>}>
      <PublicInvoicePayContent />
    </React.Suspense>
  );
}
