'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, Mail, Phone, Globe } from 'lucide-react';
import {
  updateBusinessProfileAction,
  updateDocumentDisplayAction,
  uploadWorkspaceLogoAction,
} from '@/actions/parity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export function BusinessProfileClient({ workspace }: { workspace: any }) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [display, setDisplay] = useState({
    show_email: workspace.document_display?.show_email ?? true,
    show_phone: workspace.document_display?.show_phone ?? true,
    show_website: workspace.document_display?.show_website ?? true,
    show_address: workspace.document_display?.show_address ?? true,
    show_tax_id: workspace.document_display?.show_tax_id ?? true,
  });

  const initials = (workspace.brand_name || 'InvoCo')
    .split(' ')
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  async function handleDisplayToggle(key: keyof typeof display) {
    const next = { ...display, [key]: !display[key] };
    setDisplay(next);
    const res = await updateDocumentDisplayAction(next);
    if (!res.ok) {
      toast({ title: 'Could not save preference', description: res.error, tone: 'error' });
    } else {
      toast({ title: 'Document display updated', tone: 'success' });
      router.refresh();
    }
  }

  async function handleLogoFile(file: File | null) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'Logo must be under 2 MB', tone: 'error' });
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast({ title: 'Only PNG, JPG, or WebP images are allowed', tone: 'error' });
      return;
    }

    setLogoPreview(URL.createObjectURL(file));
    const fd = new FormData();
    fd.append('logo', file);
    setUploadingLogo(true);
    const res = await uploadWorkspaceLogoAction(fd);
    setUploadingLogo(false);
    if (!res.ok) {
      toast({ title: 'Logo upload failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: 'Business logo updated', tone: 'success' });
      router.refresh();
    }
  }

  async function handleProfileSubmit(formData: FormData) {
    setSaving(true);
    const res = await updateBusinessProfileAction(formData);
    setSaving(false);
    if (!res.ok) {
      toast({ title: 'Save failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: 'Business profile saved', tone: 'success' });
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Business Profile</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Manage the business information that appears on your client-facing documents.
        </p>
      </div>

      <div className="border-b border-[#EFEFED]" />

      {/* Card 1: Identity Summary Strip */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 flex items-center gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="w-14 h-14 rounded-xl bg-[#F3F4F6] text-[#6B7280] text-lg font-semibold flex items-center justify-center shrink-0 overflow-hidden">
          {logoPreview ? (
            <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
          ) : (
            initials
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-[18px] font-semibold text-[#111827] truncate">
            {workspace.brand_name}
          </h3>
          <div className="text-[13px] text-[#6B7280] flex flex-wrap gap-x-4 gap-y-1 mt-0.5">
            {workspace.contact_email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#9CA3AF]" />
                {workspace.contact_email}
              </span>
            )}
            {workspace.contact_phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#9CA3AF]" />
                {workspace.contact_phone}
              </span>
            )}
            {workspace.website_url && (
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#9CA3AF]" />
                {workspace.website_url}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Lower Two-Column Grid: Business Logo + DOCUMENT DISPLAY */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-5">
        {/* Left Card: Business Logo */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <h3 className="text-[16px] font-semibold text-[#111827]">Business Logo</h3>
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="w-32 h-32 rounded-xl bg-[#F3F4F6] text-[#9CA3AF] text-2xl font-semibold flex items-center justify-center shrink-0 overflow-hidden border border-[#E5E7EB]">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo Preview" className="w-full h-full object-contain" />
              ) : (
                initials
              )}
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <div>
                <p className="text-[13px] font-semibold text-[#111827]">Upload Logo</p>
                <p className="text-[12px] text-[#6B7280] mt-0.5">
                  PNG, JPG or WebP up to 2MB. Recommended size: 400 × 150.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleLogoFile(e.target.files?.[0] ?? null)}
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleLogoFile(e.dataTransfer.files?.[0] ?? null);
                }}
                className={`border border-dashed rounded-xl py-6 px-4 text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-[#4F46E5] bg-[#F8F9FF]'
                    : 'border-[#D1D5DB] hover:border-[#4F46E5] hover:bg-[#F8F9FF]'
                }`}
              >
                <UploadCloud className="w-5 h-5 text-[#6B7280] mx-auto mb-1.5" />
                <p className="text-xs font-medium text-[#111827]">
                  {uploadingLogo ? 'Uploading...' : 'Click to upload or drag & drop'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: DOCUMENT DISPLAY */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-[12px] font-bold tracking-[0.06em] text-[#111827] uppercase">
            DOCUMENT DISPLAY
          </p>
          <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
            Choose which contact details should be visible on your generated documents.
          </p>

          <div className="space-y-2.5 pt-2">
            {[
              { key: 'show_email' as const, label: 'Show email on documents' },
              { key: 'show_phone' as const, label: 'Show phone on documents' },
              { key: 'show_website' as const, label: 'Show website on documents' },
              { key: 'show_address' as const, label: 'Show address on documents' },
              { key: 'show_tax_id' as const, label: 'Show Tax ID on documents' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 text-[13px] text-[#374151] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={display[item.key]}
                  onChange={() => handleDisplayToggle(item.key)}
                  className="w-4 h-4 rounded border-[#D1D5DB] accent-[#4F46E5] cursor-pointer"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Editable Business Details Form */}
      <form
        action={handleProfileSubmit}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <h3 className="text-[16px] font-semibold text-[#111827]">Business Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Brand / Studio Name *</Label>
            <Input name="brand_name" defaultValue={workspace.brand_name} required />
          </div>
          <div>
            <Label>Legal Workspace Name *</Label>
            <Input name="name" defaultValue={workspace.name} required />
          </div>
          <div>
            <Label>Contact Email</Label>
            <Input name="contact_email" type="email" defaultValue={workspace.contact_email || ''} placeholder="hello@yourdomain.com" />
          </div>
          <div>
            <Label>Contact Phone</Label>
            <Input name="contact_phone" defaultValue={workspace.contact_phone || ''} placeholder="+1 (555) 010-2400" />
          </div>
          <div>
            <Label>Website URL</Label>
            <Input name="website_url" defaultValue={workspace.website_url || ''} placeholder="https://yourdomain.com" />
          </div>
          <div>
            <Label>Street Address</Label>
            <Input name="address_text" defaultValue={workspace.address_text || ''} placeholder="548 Market St, San Francisco, CA" />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" loading={saving}>
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}

