'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { verifyPaymentAction } from '@/actions/payments';

export function PaymentVerifyActions({ paymentId, status }: { paymentId: string; status: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);

  if (status !== 'pending_verification') {
    return <span className="font-mono text-xs uppercase text-gray-500">{status}</span>;
  }

  async function decide(decision: 'verified' | 'rejected') {
    const res = await verifyPaymentAction({ id: paymentId, status: decision });
    if (!res.ok) setMsg(res.error ?? 'Failed');
    else router.refresh();
  }

  return (
    <div className="space-x-2 text-xs font-mono">
      <button type="button" onClick={() => decide('verified')} className="border border-gray-300 px-2 py-1 rounded">
        Verify
      </button>
      <button type="button" onClick={() => decide('rejected')} className="border border-red-300 text-red-700 px-2 py-1 rounded">
        Reject
      </button>
      {msg && <span className="text-red-600">{msg}</span>}
    </div>
  );
}

