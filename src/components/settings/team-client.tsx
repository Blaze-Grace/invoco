'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  UserPlus,
  Users,
  UserCheck,
  Mail,
  Search,
  Trash2,
  Shield,
  Link2,
  Copy,
  Check,
  MessageSquare,
  ExternalLink,
} from 'lucide-react';
import {
  inviteWorkspaceMemberAction,
  updateWorkspaceMemberRoleAction,
  removeWorkspaceMemberAction,
  regenerateTeamInviteLinkAction,
} from '@/actions/parity';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';

const ROLE_HINTS: Record<string, string> = {
  owner: 'Full workspace control & billing',
  admin: 'Manage team, clients, projects & billing',
  member: 'Create projects, invoices & track work',
  viewer: 'Read-only access to workspace data',
};

export function TeamClient({ members: initialMembers }: { members: any[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [members, setMembers] = useState<any[]>(initialMembers);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'invited'>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inviteInfo, setInviteInfo] = useState<{
    token: string;
    email: string;
    name?: string | null;
    role: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<any | null>(null);
  const [removing, setRemoving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchesSearch =
        !q ||
        (m.full_name || '').toLowerCase().includes(q) ||
        (m.invited_email || '').toLowerCase().includes(q) ||
        (m.role || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [members, statusFilter, search]);

  const activeCount = members.filter((m) => m.status === 'active').length;
  const invitedCount = members.filter((m) => m.status === 'invited').length;

  async function handleInvite(formData: FormData) {
    setLoading(true);
    const res = await inviteWorkspaceMemberAction(formData);
    setLoading(false);
    if (!res.ok) {
      toast({ title: 'Invite failed', description: res.error, tone: 'error' });
      return;
    }
    if ('demoMember' in res && res.demoMember) {
      setMembers((prev) => [...prev, res.demoMember!]);
    } else {
      router.refresh();
    }
    toast({ title: 'Team invite created', tone: 'success' });
    if (res.inviteToken) {
      setInviteInfo({
        token: res.inviteToken,
        email: String(formData.get('invited_email') || ''),
        name: String(formData.get('full_name') || ''),
        role: String(formData.get('role') || 'member'),
      });
    } else {
      setModalOpen(false);
    }
  }

  async function handleGenerateLinkForMember(m: any) {
    const res = await regenerateTeamInviteLinkAction(m.id);
    if (!res.ok || !res.inviteToken) {
      toast({ title: 'Could not generate link', description: res.error, tone: 'error' });
      return;
    }
    setInviteInfo({
      token: res.inviteToken,
      email: m.invited_email,
      name: m.full_name,
      role: m.role,
    });
    setModalOpen(true);
    toast({ title: 'Invitation link ready', tone: 'success' });
  }

  async function copyInviteText(text: string, which: 'link' | 'msg', label: string) {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      } else {
        setCopiedMsg(true);
        setTimeout(() => setCopiedMsg(false), 1800);
      }
      toast({ title: `${label} copied`, tone: 'success' });
    } catch {
      toast({ title: 'Copy failed', tone: 'error' });
    }
  }

  async function handleRoleChange(memberId: string, nextRole: 'admin' | 'member' | 'viewer') {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m))
    );
    const res = await updateWorkspaceMemberRoleAction(memberId, nextRole);
    if (!res.ok) {
      toast({ title: 'Role update failed', description: res.error, tone: 'error' });
      router.refresh();
      return;
    }
    toast({ title: `Role updated to ${nextRole}`, tone: 'success' });
  }

  async function confirmRemove() {
    if (!removeTarget) return;
    setRemoving(true);
    const res = await removeWorkspaceMemberAction(removeTarget.id);
    setRemoving(false);
    if (!res.ok) {
      toast({ title: 'Could not remove member', description: res.error, tone: 'error' });
      return;
    }
    setMembers((prev) => prev.filter((m) => m.id !== removeTarget.id));
    setRemoveTarget(null);
    toast({ title: 'Member removed from workspace', tone: 'success' });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold text-[#111827]">Team ({members.length})</h2>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Invite collaborators, assign workspace permissions, and manage pending invites.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setInviteInfo(null);
            setModalOpen(true);
          }}
        >
          <UserPlus className="w-3.5 h-3.5" />
          Invite Member
        </Button>
      </div>

      {/* Pastel KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard className="p-4 !bg-[#D8CEFF] !border-[#C7B8FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </span>
            <span>Total Seats</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{members.length}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#8CE6B4] !border-[#73DB9F] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <UserCheck className="w-3.5 h-3.5" />
            </span>
            <span>Active Members</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{activeCount}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#BBD5FF] !border-[#A3C4FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Mail className="w-3.5 h-3.5" />
            </span>
            <span>Pending Invites</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{invitedCount}</p>
        </GlassCard>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'active', 'invited'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
                  : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F9FAFB]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, role..."
            className="pl-8"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members found"
          description="Invite a collaborator or clear your search filter."
        />
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {filtered.map((m) => {
              const name = m.full_name || 'Pending Member';
              const initials = name
                .split(' ')
                .slice(0, 2)
                .map((w: string) => w[0])
                .join('')
                .toUpperCase();

              return (
                <GlassCard key={m.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#D8CEFF] text-[#111827] font-semibold text-xs flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#111827] truncate">{name}</p>
                        <p className="font-mono text-xs text-[#6B7280] truncate">{m.invited_email}</p>
                      </div>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFEFED]">
                    {m.role === 'owner' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4338CA] text-xs font-semibold uppercase">
                        <Shield className="w-3 h-3" />
                        Owner
                      </span>
                    ) : (
                      <Select
                        value={m.role}
                        onChange={(e) =>
                          handleRoleChange(m.id, e.target.value as 'admin' | 'member' | 'viewer')
                        }
                        className="w-32 h-8 text-xs"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                        <option value="viewer">Viewer</option>
                      </Select>
                    )}
                    <div className="flex items-center gap-2">
                      {m.status === 'invited' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleGenerateLinkForMember(m)}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          Get Link
                        </Button>
                      )}
                      {m.role !== 'owner' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setRemoveTarget(m)}
                          className="text-[#BE123C]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <DataTable>
              <DataTableHead>
                <tr>
                  <th className="p-3.5">Member</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Role & Permissions</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </DataTableHead>
              <DataTableBody>
                {filtered.map((m) => {
                  const name = m.full_name || 'Pending Member';
                  const initials = name
                    .split(' ')
                    .slice(0, 2)
                    .map((w: string) => w[0])
                    .join('')
                    .toUpperCase();

                  return (
                    <DataTableRow key={m.id}>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#D8CEFF] text-[#111827] font-semibold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <span className="font-semibold text-[#111827]">{name}</span>
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-xs text-[#6B7280]">
                        {m.invited_email}
                      </td>
                      <td className="p-3.5">
                        {m.role === 'owner' ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#EEF2FF] text-[#4338CA] text-xs font-semibold uppercase">
                              <Shield className="w-3 h-3" />
                              Owner
                            </span>
                            <p className="text-[11px] text-[#6B7280] mt-0.5">
                              {ROLE_HINTS.owner}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <Select
                              value={m.role}
                              onChange={(e) =>
                                handleRoleChange(
                                  m.id,
                                  e.target.value as 'admin' | 'member' | 'viewer'
                                )
                              }
                              className="w-32 h-8 text-xs font-medium"
                            >
                              <option value="admin">Admin</option>
                              <option value="member">Member</option>
                              <option value="viewer">Viewer</option>
                            </Select>
                            <p className="text-[11px] text-[#6B7280] mt-0.5">
                              {ROLE_HINTS[m.role] || ''}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <StatusBadge status={m.status} />
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {m.status === 'invited' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGenerateLinkForMember(m)}
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              Get Link
                            </Button>
                          )}
                          {m.role !== 'owner' ? (
                            <button
                              type="button"
                              onClick={() => setRemoveTarget(m)}
                              className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#BE123C] hover:bg-rose-50 transition-colors cursor-pointer"
                              aria-label="Remove member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="text-xs text-[#9CA3AF]">—</span>
                          )}
                        </div>
                      </td>
                    </DataTableRow>
                  );
                })}
              </DataTableBody>
            </DataTable>
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={inviteInfo ? 'Share Team Invitation Link' : 'Invite Workspace Member'}
        description={
          inviteInfo
            ? 'Send this one-click invitation link so your teammate can join your workspace.'
            : 'Create a pending seat and generate a secure invitation link.'
        }
      >
        {inviteInfo ? (
          (() => {
            const origin = typeof window !== 'undefined' ? window.location.origin : '';
            const invitePath = `/invite/${inviteInfo.token}`;
            const fullUrl = `${origin}${invitePath}`;
            const msg = `Hi ${inviteInfo.name || 'there'},\n\nYou've been invited to join our InvoCo workspace as ${inviteInfo.role.toUpperCase()}.\n\nAccept your invitation and join here:\n${fullUrl}`;
            const mailtoUrl = `mailto:${encodeURIComponent(inviteInfo.email)}?subject=${encodeURIComponent(
              'You are invited to join InvoCo'
            )}&body=${encodeURIComponent(msg)}`;

            return (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Invitation Link</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={fullUrl}
                      onFocus={(e) => e.target.select()}
                      className="font-mono text-xs bg-[#F9FAFB]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => copyInviteText(fullUrl, 'link', 'Invite link')}
                      className="shrink-0"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedLink ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                  <p className="text-[11px] text-[#6B7280]">
                    This link works once. You can regenerate a fresh link anytime from the Team table.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyInviteText(msg, 'msg', 'Invite message')}
                    className="justify-start"
                  >
                    {copiedMsg ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <MessageSquare className="w-3.5 h-3.5" />}
                    Copy Invite Message
                  </Button>
                  <a href={mailtoUrl} className="block">
                    <Button type="button" size="sm" variant="outline" className="w-full justify-start">
                      <Mail className="w-3.5 h-3.5" />
                      Send via Email
                    </Button>
                  </a>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#EFEFED]">
                  <a
                    href={invitePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F46E5] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Preview Invite Page
                  </a>
                  <Button size="sm" onClick={() => setModalOpen(false)}>Done</Button>
                </div>
              </div>
            );
          })()
        ) : (
          <form action={handleInvite} className="space-y-3">
            <div>
              <Label>Full Name</Label>
              <Input name="full_name" placeholder="Alex Rivera" />
            </div>
            <div>
              <Label>Email *</Label>
              <Input name="invited_email" type="email" required placeholder="alex@yourdomain.com" />
            </div>
            <div>
              <Label>Role</Label>
              <Select name="role" defaultValue="member">
                <option value="admin">Admin — Manage team, clients & billing</option>
                <option value="member">Member — Create projects & invoices</option>
                <option value="viewer">Viewer — Read-only access</option>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" loading={loading}>Generate Invite Link</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={confirmRemove}
        title="Remove Team Member?"
        description={`Remove ${removeTarget?.full_name || removeTarget?.invited_email || 'this member'} from your workspace?`}
        confirmLabel="Remove Member"
        variant="danger"
        loading={removing}
      />
    </div>
  );
}
