'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateProjectStatusAction, type ProjectStatus } from '@/actions/projects';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';

export function ProjectStatusSwitcher({
  projectId,
  initialStatus,
}: {
  projectId: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);

  async function handleChange(nextStatus: string) {
    setStatus(nextStatus);
    setSaving(true);
    const res = await updateProjectStatusAction(projectId, nextStatus as ProjectStatus);
    setSaving(false);
    if (!res.ok) {
      toast({ title: 'Could not update status', description: res.error, tone: 'error' });
      return;
    }
    toast({ title: `Project marked ${nextStatus.replace('_', ' ')}`, tone: 'success' });
    router.refresh();
  }

  return (
    <Select
      value={status}
      disabled={saving}
      onChange={(e) => handleChange(e.target.value)}
      aria-label="Project Status"
      className="w-36 h-8 text-xs font-medium"
    >
      <option value="planning">Planning</option>
      <option value="active">Active</option>
      <option value="in_review">In Review</option>
      <option value="completed">Completed</option>
      <option value="on_hold">On Hold</option>
      <option value="cancelled">Cancelled</option>
    </Select>
  );
}

