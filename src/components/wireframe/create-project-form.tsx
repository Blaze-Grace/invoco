'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createProjectAction } from '@/actions/projects';

export function CreateProjectForm({
  clients,
  defaultCurrency = 'USD',
}: {
  clients: { id: string; company_name: string }[];
  defaultCurrency?: string;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(formData: FormData) {
    setLoading(true);
    setMsg(null);
    const res = await createProjectAction(formData);
    setLoading(false);
    if (!res.ok) setMsg(`Error: ${res.error}`);
    else {
      setMsg('Project created.');
      router.refresh();
    }
  }

  return (
    <form action={onSubmit} className="border border-gray-300 rounded p-4 space-y-3 text-sm">
      <h2 className="font-bold">Create New Project</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select name="client_id" required className="border border-gray-300 rounded px-2.5 py-1.5">
          <option value="">Select Client *</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.company_name}
            </option>
          ))}
        </select>
        <input name="name" required placeholder="Project Name *" className="border border-gray-300 rounded px-2.5 py-1.5" />
        <select name="billing_model" defaultValue="milestone" className="border border-gray-300 rounded px-2.5 py-1.5">
          <option value="milestone">Milestone</option>
          <option value="fixed">Fixed</option>
          <option value="retainer">Retainer</option>
          <option value="hourly">Hourly</option>
        </select>
        <input name="budget" type="number" step="0.01" defaultValue="0" placeholder="Budget" className="border border-gray-300 rounded px-2.5 py-1.5 font-mono" />
        <select name="currency" defaultValue={defaultCurrency} className="border border-gray-300 rounded px-2.5 py-1.5">
          <option value="USD">USD</option>
          <option value="INR">INR</option>
          <option value="EUR">EUR</option>
          <option value="GBP">GBP</option>
        </select>
        <input name="service_type" defaultValue="discord_studio" placeholder="Service Type" className="border border-gray-300 rounded px-2.5 py-1.5" />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={loading} className="bg-gray-900 text-white px-4 py-1.5 rounded text-xs font-medium">
          {loading ? 'Creating...' : 'Create Project'}
        </button>
        {msg && <span className="text-xs font-mono">{msg}</span>}
      </div>
    </form>
  );
}

