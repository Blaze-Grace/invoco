'use client';

import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { rotateClientPortalTokenAction } from '@/actions/clients';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { useToast } from '@/components/ui/toast';

export function RotatePortalTokenButton({ clientId }: { clientId: string }) {
  const { toast } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRotate() {
    setLoading(true);
    setError(null);
    const res = await rotateClientPortalTokenAction(clientId);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed');
      toast({ title: 'Could not rotate token', description: res.error, tone: 'error' });
    } else if (res.portalToken) {
      setToken(res.portalToken);
      toast({ title: 'Portal token rotated', tone: 'success' });
    }
  }

  return (
    <div className="space-y-2.5">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        loading={loading}
        onClick={handleRotate}
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Generate / Rotate Portal Link</span>
      </Button>
      {token && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-2.5 text-xs font-mono">
          <span className="text-[#111827] break-all">
            {typeof window !== 'undefined' ? `${window.location.origin}/portal/${token}` : `/portal/${token}`}
          </span>
          <CopyButton
            value={typeof window !== 'undefined' ? `${window.location.origin}/portal/${token}` : `/portal/${token}`}
            label="Copy"
          />
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
