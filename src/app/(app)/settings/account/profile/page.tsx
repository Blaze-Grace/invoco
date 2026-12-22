'use client';

import React, { useState } from 'react';
import { updatePersonalProfileAction } from '@/actions/parity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export default function PersonalProfileSettingsPage() {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    const res = await updatePersonalProfileAction(formData);
    setSaving(false);
    if (!res.ok) toast({ title: 'Could not save profile', description: res.error, tone: 'error' });
    else toast({ title: 'Personal profile updated', tone: 'success' });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Personal Profile</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Update your display name and role shown in the workspace sidebar.
        </p>
      </div>
      <div className="border-b border-[#EFEFED]" />

      <form
        action={onSubmit}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Full Name *</Label>
            <Input name="full_name" required placeholder="Studio Founder" />
          </div>
          <div>
            <Label>Job Title</Label>
            <Input name="job_title" placeholder="Principal / Managing Director" />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>Save Profile</Button>
        </div>
      </form>
    </div>
  );
}

