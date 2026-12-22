'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClientAction } from '@/actions/clients';

export function CreateClientForm({ defaultCurrency = 'USD' }: { defaultCurrency?: string }) {
  const router = useRouter();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [portalToken, setPortalToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    setStatusMsg(null);
    setPortalToken(null);
    const res = await createClientAction(formData);
    setSubmitting(false);

    if (!res.ok) {
      setStatusMsg(`Error: ${res.error}`);
      return;
    }

    setStatusMsg('Client created.');
    if (res.portalToken) {
      setPortalToken(res.portalToken);
    }
    router.refresh();
  }

  return (
    <form action={handleSubmit} className="border border-gray-300 rounded p-4 space-y-3 text-sm">
      <h2 className="font-bold">Add New Client</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input name="company_name" required placeholder="Company Name *" className="border border-gray-300 rounded px-2.5 py-1.5" />
        <input name="contact_name" required placeholder="Contact Name *" className="border border-gray-300 rounded px-2.5 py-1.5" />
        <input name="contact_email" type="email" required placeholder="Contact Email *" className="border border-gray-300 rounded px-2.5 py-1.5" />
        <input name="country" defaultValue="US" placeholder="Country (US, IN, GB)" className="border border-gray-300 rounded px-2.5 py-1.5" />
        <select name="preferred_currency" defaultValue={defaultCurrency} className="border border-gray-300 rounded px-2.5 py-1.5">
          <option value="USD">USD</option>
          <option value="INR">INR</option>
          <option value="EUR">EUR</option>
          <option value="GBP">GBP</option>
        </select>
        <input name="tax_number" placeholder="Tax / GST / EIN (optional)" className="border border-gray-300 rounded px-2.5 py-1.5" />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="bg-gray-900 text-white px-4 py-1.5 rounded text-xs font-medium disabled:opacity-50"
        >
          {submitting ? 'Saving...' : 'Create Client'}
        </button>
        {statusMsg && <span className="text-xs font-mono text-gray-700">{statusMsg}</span>}
      </div>

      {portalToken && (
        <div className="text-xs font-mono bg-gray-100 p-2 rounded border border-gray-300">
          Generated Portal URL (save now): <strong>/portal/{portalToken}</strong>
        </div>
      )}
    </form>
  );
}

