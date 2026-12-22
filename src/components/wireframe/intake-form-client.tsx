'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { submitPublicIntakeAction } from '@/actions/polish';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export function IntakeFormClient({
  token,
  brandName,
}: {
  token: string;
  brandName: string;
}) {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(formData: FormData) {
    setLoading(true);
    const res = await submitPublicIntakeAction(formData);
    setLoading(false);
    if (!res.ok) {
      toast({ title: 'Submission failed', description: res.error, tone: 'error' });
      return;
    }
    setSubmitted(true);
    toast({ title: 'Project brief received', tone: 'success' });
  }

  if (submitted) {
    return (
      <GlassCard variant="elevated" accentTop className="p-8 text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-full bg-emerald-400/10 border border-emerald-400/30 flex items-center justify-center text-emerald-700">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900">Brief Submitted</h2>
        <p className="text-xs text-slate-600">
          Thank you! {brandName} has received your project brief and will follow up shortly.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="elevated" accentTop className="p-6 sm:p-8 space-y-5">
      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-900">
          {brandName} · Project Intake
        </p>
        <h1 className="text-2xl font-semibold text-slate-900 mt-1">Start a New Project Brief</h1>
      </div>

      <form action={onSubmit} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        {/* Honeypot anti-spam field */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Your Name *</Label>
            <Input name="contact_name" required placeholder="Elena Vance" />
          </div>
          <div>
            <Label>Company / Studio *</Label>
            <Input name="company_name" required placeholder="Nebula Labs" />
          </div>
          <div>
            <Label>Email *</Label>
            <Input name="contact_email" type="email" required placeholder="elena@nebulalabs.io" />
          </div>
          <div>
            <Label>Discord Handle</Label>
            <Input name="discord_handle" placeholder="@elena" />
          </div>
          <div>
            <Label>Preferred Currency</Label>
            <Select name="preferred_currency" defaultValue="USD">
              <option value="USD">USD</option>
              <option value="INR">INR</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </Select>
          </div>
          <div>
            <Label>Target Budget</Label>
            <Input name="target_budget" type="number" min="0" step="1" defaultValue="2500" className="font-mono" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Project Title *</Label>
            <Input name="project_title" required placeholder="Discord Community + Bot Build" />
          </div>
          <div>
            <Label>Target Timeline</Label>
            <Input name="timeline" placeholder="e.g. 3–4 weeks" />
          </div>
        </div>

        <div>
          <Label>Brief Scope *</Label>
          <Textarea name="brief_scope" required rows={4} placeholder="Describe goals, deliverables, and key requirements..." />
        </div>

        <Button type="submit" size="lg" loading={loading} className="w-full">
          Submit Project Brief
        </Button>
      </form>
    </GlassCard>
  );
}

