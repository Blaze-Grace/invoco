'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Users,
  FilePenLine,
  Receipt,
  Building2,
  ArrowRight,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const TUTORIAL_STORAGE_KEY = 'invoco_tutorial_completed';

const STEPS = [
  {
    icon: Sparkles,
    badgeBg: 'bg-[#D8CEFF] text-[#111827]',
    title: 'Welcome to InvoCo',
    description:
      'Your all-in-one workspace to manage clients, organize projects, send scope updates, and get paid faster.',
  },
  {
    icon: Users,
    badgeBg: 'bg-[#BBD5FF] text-[#111827]',
    title: 'Clients & Projects',
    description:
      'Add a client to automatically generate their private portal link, then track project milestones, files, and approvals in one place.',
  },
  {
    icon: FilePenLine,
    badgeBg: 'bg-[#8CE6B4] text-[#111827]',
    title: 'Client Change Requests',
    description:
      'Need extra budget or scope changes? Send a Change Request link showing the previous contract and added cost so clients can approve, decline, or leave a note.',
  },
  {
    icon: Receipt,
    badgeBg: 'bg-[#169195] text-white',
    title: 'Invoices & Team Collaboration',
    description:
      'Create multi-currency invoices, track client payment proofs, and invite teammates with one-click invitation links.',
  },
  {
    icon: Building2,
    badgeBg: 'bg-[#C4F468] text-[#111827]',
    title: 'Set Up Your Business Profile',
    description:
      'Add your business name, logo, email, phone, and address so every invoice, contract, and client portal displays your brand.',
  },
];

export function WelcomeTutorial({
  forceOpen,
  onForceClose,
}: {
  forceOpen?: boolean;
  onForceClose?: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (forceOpen) {
      const t = setTimeout(() => {
        setStepIndex(0);
        setOpen(true);
      }, 10);
      return () => clearTimeout(t);
    }

    try {
      const done = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
      if (done !== 'true') {
        const timer = setTimeout(() => {
          setOpen(true);
        }, 350);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors
    }
  }, [forceOpen]);

  function finishTutorial(goToProfile = false) {
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
    onForceClose?.();
    if (goToProfile) {
      router.push('/settings/business/profile');
    }
  }

  function handleNext() {
    if (stepIndex < STEPS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      finishTutorial(true);
    }
  }

  if (!open) return null;

  const current = STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs animate-backdrop-in">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5E7EB] shadow-2xl p-6 space-y-5 text-[#111827] animate-modal-in">
        <div className="flex items-start justify-between gap-3">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${current.badgeBg}`}>
            <Icon className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={() => finishTutorial(false)}
            aria-label="Skip tutorial"
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#6B7280]">
            {isLast
              ? 'Final Step · Business Setup'
              : `Quick Tour · Step ${stepIndex + 1} of ${STEPS.length - 1}`}
          </p>
          <h3 className="text-xl font-bold text-[#111827]">{current.title}</h3>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            {current.description}
          </p>
        </div>

        {/* Step Progress Dots */}
        <div className="flex items-center gap-1.5 pt-1">
          {STEPS.map((s, idx) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === stepIndex
                  ? 'w-6 bg-[#111827]'
                  : idx < stepIndex
                  ? 'w-2.5 bg-[#C4F468]'
                  : 'w-2.5 bg-[#E5E7EB]'
              }`}
            />
          ))}
        </div>

        {/* 2 Clear Actions */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#EFEFED]">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => finishTutorial(false)}
            className="text-[#6B7280] hover:text-[#111827]"
          >
            {isLast ? 'Maybe Later' : 'Skip Tutorial'}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleNext}
          >
            <span>{isLast ? 'Set Up Business Profile' : 'Next'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
