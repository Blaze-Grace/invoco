'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Link2, Save, FileText } from 'lucide-react';
import { createChangeRequestAction, sendChangeRequestLinkAction } from '@/actions/changeRequests';
import { formatMoney } from '@/lib/money';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { ShareChangeRequestModal } from './share-link-modal';

interface ScopeItemDraft {
  type: 'added' | 'modified' | 'removed';
  title: string;
  cost_delta: number;
}

export function ChangeRequestForm({
  projects,
  clients,
  agreements,
  defaultProjectId,
}: {
  projects: any[];
  clients: any[];
  agreements: any[];
  defaultProjectId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const initialProjId = defaultProjectId || projects[0]?.id || '';
  const [projectId, setProjectId] = useState(initialProjId);
  const [title, setTitle] = useState('');
  const [reason, setReason] = useState('Scope Addition');
  const [description, setDescription] = useState('');
  const [impactAmount, setImpactAmount] = useState<string>('0');
  const [impactDays, setImpactDays] = useState<string>('0');
  const [scopeItems, setScopeItems] = useState<ScopeItemDraft[]>([
    { type: 'added', title: '', cost_delta: 0 },
  ]);
  const [submitting, setSubmitting] = useState<'draft' | 'link' | null>(null);

  const [shareState, setShareState] = useState<{
    open: boolean;
    sharePath: string;
    changeNumber?: string | null;
    createdId?: string;
  }>({ open: false, sharePath: '' });

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId) ?? null,
    [projects, projectId]
  );

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedProject?.client_id) ?? null,
    [clients, selectedProject]
  );

  const projectAgreements = useMemo(
    () => agreements.filter((a) => a.project_id === projectId),
    [agreements, projectId]
  );

  const defaultAgreement = useMemo(
    () =>
      projectAgreements.find((a) => a.status === 'signed') ||
      projectAgreements.find((a) => a.status === 'sent') ||
      projectAgreements[0] ||
      null,
    [projectAgreements]
  );

  const [agreementId, setAgreementId] = useState<string>(defaultAgreement?.id || '');
  const activeAgreement =
    projectAgreements.find((a) => a.id === agreementId) || defaultAgreement;

  const currency = selectedProject?.currency || 'USD';
  const baselineTotal = Number(selectedProject?.budget || 0);
  const deltaNum = Number(impactAmount || 0);
  const updatedTotal = Math.max(0, baselineTotal + deltaNum);

  function addScopeRow() {
    setScopeItems((prev) => [...prev, { type: 'added', title: '', cost_delta: 0 }]);
  }

  function updateScopeRow(idx: number, patch: Partial<ScopeItemDraft>) {
    setScopeItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function removeScopeRow(idx: number) {
    setScopeItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(mode: 'draft' | 'link') {
    if (!selectedProject) {
      toast({ title: 'Select a project first', tone: 'error' });
      return;
    }
    if (!title.trim() || !description.trim()) {
      toast({ title: 'Title and description are required', tone: 'error' });
      return;
    }

    setSubmitting(mode);
    const cleanedItems = scopeItems.filter((s) => s.title.trim().length > 0);

    const createRes = await createChangeRequestAction(
      {
        project_id: selectedProject.id,
        client_id: selectedProject.client_id,
        title: title.trim(),
        description: description.trim(),
        reason,
        agreement_id: activeAgreement?.id || null,
        scope_items: cleanedItems,
        impact_amount: deltaNum,
        impact_days: Number(impactDays || 0),
        currency,
        requested_by: 'owner',
      },
      { initialStatus: mode === 'draft' ? 'draft' : 'submitted' }
    );

    if (!createRes.ok || !createRes.id) {
      setSubmitting(null);
      toast({ title: 'Failed to create change request', description: createRes.error, tone: 'error' });
      return;
    }

    if (mode === 'draft') {
      setSubmitting(null);
      toast({ title: 'Saved as draft', tone: 'success' });
      router.push(`/change-requests/${createRes.id}`);
      return;
    }

    const linkRes = await sendChangeRequestLinkAction(createRes.id);
    setSubmitting(null);

    if (!linkRes.ok || !linkRes.sharePath) {
      toast({
        title: 'Change request saved, but link failed',
        description: linkRes.error,
        tone: 'error',
      });
      router.push(`/change-requests/${createRes.id}`);
      return;
    }

    toast({ title: 'Client review link ready', tone: 'success' });
    setShareState({
      open: true,
      sharePath: linkRes.sharePath,
      changeNumber: linkRes.changeNumber,
      createdId: createRes.id,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/change-requests">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Change Requests
          </Button>
        </Link>
      </div>

      <PageHeader
        eyebrow="Scope Control"
        title="New Change Request"
        subtitle="Document required scope changes, freeze the baseline contract, and generate a direct client approval link."
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_0.7fr] gap-6 items-start">
        {/* Left Form */}
        <GlassCard className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Project *</Label>
              <Select
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setAgreementId('');
                }}
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label>Reason</Label>
              <Select value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="Scope Addition">Scope Addition</option>
                <option value="Extra Revision">Extra Revision</option>
                <option value="Timeline Acceleration">Timeline Acceleration</option>
                <option value="Third-Party Integration">Third-Party Integration</option>
                <option value="Other">Other</option>
              </Select>
            </div>
          </div>

          {projectAgreements.length > 0 && (
            <div>
              <Label>Baseline Contract Reference</Label>
              <Select
                value={activeAgreement?.id || ''}
                onChange={(e) => setAgreementId(e.target.value)}
              >
                {projectAgreements.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.status}) — {formatMoney(Number(a.total_value || 0), a.currency)}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <Label>Change Request Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Add Stripe Subscription Role Sync"
            />
          </div>

          <div>
            <Label>Required Changes Summary *</Label>
            <Textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe clearly what is being added, modified, or removed..."
            />
          </div>

          {/* Structured Scope Breakdown */}
          <div className="space-y-3 pt-2 border-t border-[#EFEFED]">
            <div className="flex items-center justify-between">
              <div>
                <Label className="mb-0">Structured Scope Breakdown</Label>
                <p className="text-[11px] text-[#6B7280]">
                  Optional itemized list shown to the client on the review page.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addScopeRow}>
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </Button>
            </div>

            <div className="space-y-2">
              {scopeItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-3">
                    <Select
                      value={item.type}
                      onChange={(e) =>
                        updateScopeRow(idx, {
                          type: e.target.value as 'added' | 'modified' | 'removed',
                        })
                      }
                    >
                      <option value="added">Added</option>
                      <option value="modified">Modified</option>
                      <option value="removed">Removed</option>
                    </Select>
                  </div>
                  <div className="col-span-6">
                    <Input
                      value={item.title}
                      onChange={(e) => updateScopeRow(idx, { title: e.target.value })}
                      placeholder="Deliverable or task change..."
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      step="0.01"
                      value={item.cost_delta}
                      onChange={(e) =>
                        updateScopeRow(idx, { cost_delta: Number(e.target.value || 0) })
                      }
                      className="font-mono text-right"
                      placeholder="0"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeScopeRow(idx)}
                      className="p-2 text-[#6B7280] hover:text-[#BE123C] cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Money & Timeline Delta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EFEFED]">
            <div>
              <Label>Amount Added / Reduced ({currency}) *</Label>
              <Input
                type="number"
                step="0.01"
                value={impactAmount}
                onChange={(e) => setImpactAmount(e.target.value)}
                className="font-mono"
              />
              <p className="text-[11px] text-[#6B7280] mt-1">
                Use positive for additions, negative for reductions.
              </p>
            </div>
            <div>
              <Label>Timeline Shift (Days)</Label>
              <Input
                type="number"
                step="1"
                value={impactDays}
                onChange={(e) => setImpactDays(e.target.value)}
                className="font-mono"
              />
              <p className="text-[11px] text-[#6B7280] mt-1">
                e.g., 3 adds 3 days to the target deadline.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#EFEFED]">
            <Button
              type="button"
              variant="outline"
              disabled={submitting !== null}
              onClick={() => handleSubmit('draft')}
            >
              <Save className="w-4 h-4" />
              {submitting === 'draft' ? 'Saving...' : 'Save as Draft'}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={submitting !== null}
              onClick={() => handleSubmit('link')}
            >
              <Link2 className="w-4 h-4" />
              {submitting === 'link' ? 'Generating Link...' : 'Save & Get Client Link'}
            </Button>
          </div>
        </GlassCard>

        {/* Right Live Preview Summary */}
        <div className="space-y-4">
          <GlassCard className="p-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Commercial Impact Preview
            </p>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-[#4B5563]">
                <span>Previous Total</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(baselineTotal, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">
                  {deltaNum >= 0 ? 'Amount Added' : 'Amount Reduced'}
                </span>
                <span className="font-mono font-semibold tabular-nums px-2 py-0.5 rounded-lg bg-[#ECFDF5] text-[#047857]">
                  {deltaNum >= 0 ? '+' : ''}
                  {formatMoney(deltaNum, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-[#EFEFED] font-bold text-[#111827]">
                <span>New Updated Total</span>
                <span className="font-mono text-lg tabular-nums">
                  {formatMoney(updatedTotal, currency)}
                </span>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              <FileText className="w-3.5 h-3.5" />
              <span>Previous Contract Attached</span>
            </div>
            {activeAgreement ? (
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#111827]">{activeAgreement.title}</p>
                <p className="text-[#6B7280]">
                  Value: <span className="font-mono">{formatMoney(Number(activeAgreement.total_value || 0), activeAgreement.currency)}</span> · Status: {activeAgreement.status}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">
                No formal agreement found — the client review link will display the project baseline & milestones instead.
              </p>
            )}
          </GlassCard>
        </div>
      </div>

      <ShareChangeRequestModal
        open={shareState.open}
        onClose={() => {
          setShareState({ open: false, sharePath: '' });
          if (shareState.createdId) {
            router.push(`/change-requests/${shareState.createdId}`);
          }
        }}
        sharePath={shareState.sharePath}
        changeNumber={shareState.changeNumber}
        title={title}
        clientName={selectedClient?.contact_name}
        clientEmail={selectedClient?.contact_email}
        clientPhone={selectedClient?.phone}
        impactAmount={deltaNum}
        currency={currency}
      />
    </div>
  );
}

