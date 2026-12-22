'use client';

import React, { useState } from 'react';
import { Copy, Check, Mail, MessageSquare, Share2, ExternalLink } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMoney } from '@/lib/money';
import { useToast } from '@/components/ui/toast';

export function ShareChangeRequestModal({
  open,
  onClose,
  sharePath,
  changeNumber,
  title,
  clientName,
  clientEmail,
  clientPhone,
  impactAmount,
  currency,
}: {
  open: boolean;
  onClose: () => void;
  sharePath: string;
  changeNumber?: string | null;
  title: string;
  clientName?: string | null;
  clientEmail?: string | null;
  clientPhone?: string | null;
  impactAmount: number;
  currency: string;
}) {
  const { toast } = useToast();
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedDiscord, setCopiedDiscord] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const fullUrl = `${origin}${sharePath}`;
  const formattedDelta = `${impactAmount >= 0 ? '+' : ''}${formatMoney(impactAmount, currency)}`;
  const greetingName = clientName || 'there';

  const messageBody = `Hi ${greetingName},\n\nI've prepared a Change Request (${changeNumber || 'CR'}: ${title}) for your review.\nCommercial Impact: ${formattedDelta}\n\nYou can review the previous contract, required changes, and approve, decline, or leave a note directly here:\n${fullUrl}\n\nThanks!`;

  const discordMessage = `**Change Request Ready for Review (${changeNumber || 'CR'})**\n> **${title}**\n> Impact: \`${formattedDelta}\`\n> Review & Approve / Add Note: ${fullUrl}`;

  const phoneDigits = (clientPhone || '').replace(/[^\d]/g, '');
  const whatsappUrl =
    phoneDigits.length >= 7
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(messageBody)}`
      : null;

  const mailtoUrl = `mailto:${encodeURIComponent(clientEmail || '')}?subject=${encodeURIComponent(
    `Change Request ${changeNumber ? `${changeNumber}: ` : ''}${title}`
  )}&body=${encodeURIComponent(messageBody)}`;

  async function copyText(text: string, setter: (v: boolean) => void, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      toast({ title: `${label} copied`, tone: 'success' });
      setTimeout(() => setter(false), 1800);
    } catch {
      toast({ title: 'Copy failed', tone: 'error' });
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share Change Request Link"
      description="Send this secure review link so your client can compare the previous contract, see the added cost, and approve, decline, or leave a note."
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#111827] block">
            Client Review URL
          </label>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={fullUrl}
              onFocus={(e) => e.target.select()}
              className="font-mono text-xs bg-[#F9FAFB]"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => copyText(fullUrl, setCopiedUrl, 'Review link')}
              className="shrink-0"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <p className="text-[11px] text-[#6B7280]">
            For security, this raw token is only shown once. You can regenerate a fresh link anytime from the change request page.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyText(messageBody, setCopiedMsg, 'Client message')}
            className="justify-start"
          >
            {copiedMsg ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Message
          </Button>

          <a href={mailtoUrl} className="block">
            <Button type="button" variant="outline" size="sm" className="w-full justify-start">
              <Mail className="w-3.5 h-3.5" />
              Send Email
            </Button>
          </a>

          {whatsappUrl && (
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="block">
              <Button type="button" variant="outline" size="sm" className="w-full justify-start">
                <Share2 className="w-3.5 h-3.5" />
                WhatsApp
              </Button>
            </a>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyText(discordMessage, setCopiedDiscord, 'Discord DM')}
            className="justify-start"
          >
            {copiedDiscord ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <MessageSquare className="w-3.5 h-3.5" />}
            Copy for Discord DM
          </Button>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#EFEFED]">
          <a
            href={sharePath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F46E5] hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview Client View
          </a>
          <Button type="button" variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}

