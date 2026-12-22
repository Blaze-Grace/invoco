'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Pencil, Plus } from 'lucide-react';
import { updateClientAction } from '@/actions/clients';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export function ClientDossierActions({ client }: { client: any }) {
  const router = useRouter();
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [companyName, setCompanyName] = useState(client.company_name || '');
  const [contactName, setContactName] = useState(client.contact_name || '');
  const [contactEmail, setContactEmail] = useState(client.contact_email || '');
  const [phone, setPhone] = useState(client.phone || '');
  const [country, setCountry] = useState(client.country || 'US');
  const [currency, setCurrency] = useState(client.preferred_currency || 'USD');
  const [taxNumber, setTaxNumber] = useState(client.tax_number || '');
  const [status, setStatus] = useState(client.status || 'active');
  const [notes, setNotes] = useState(client.notes || '');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateClientAction({
      id: client.id,
      company_name: companyName,
      contact_name: contactName,
      contact_email: contactEmail,
      phone,
      country,
      preferred_currency: currency,
      tax_number: taxNumber,
      status,
      notes,
    });
    setSaving(false);

    if (!res.ok) {
      toast({ title: 'Update failed', description: res.error, tone: 'error' });
      return;
    }

    toast({ title: 'Client details updated', tone: 'success' });
    setEditOpen(false);
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
          <Pencil className="w-3.5 h-3.5" />
          Edit Client
        </Button>
        <Link href="/invoices/new">
          <Button size="sm" variant="primary">
            <Plus className="w-3.5 h-3.5" />
            New Invoice
          </Button>
        </Link>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Client Details"
        description="Update billing contact, preferred currency, tax ID, and account status."
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Company Name *</Label>
              <Input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
            <div>
              <Label>Contact Name *</Label>
              <Input
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </div>
            <div>
              <Label>Contact Email *</Label>
              <Input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>
            <div>
              <Label>Phone / WhatsApp</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <Label>Country</Label>
              <Input value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
            <div>
              <Label>Preferred Currency</Label>
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </Select>
            </div>
            <div>
              <Label>Tax / GST / EIN</Label>
              <Input value={taxNumber} onChange={(e) => setTaxNumber(e.target.value)} />
            </div>
            <div>
              <Label>Account Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="active">Active</option>
                <option value="lead">Lead</option>
                <option value="paused">Paused</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Internal Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

