'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MonitorDown, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SHORTCUT_DONE_KEY = 'invoco_desktop_shortcut_done';
const SHORTCUT_SNOOZE_SESSION_KEY = 'invoco_shortcut_snoozed_session';
const TUTORIAL_DONE_KEY = 'invoco_tutorial_completed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function DesktopShortcutPrompt() {
  const [open, setOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [canAutoInstall, setCanAutoInstall] = useState(false);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration errors on unsupported environments
      });
    }

    try {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

      if (isStandalone) {
        window.localStorage.setItem(SHORTCUT_DONE_KEY, 'true');
        return;
      }

      if (window.localStorage.getItem(SHORTCUT_DONE_KEY) === 'true') {
        return;
      }

      if (window.sessionStorage.getItem(SHORTCUT_SNOOZE_SESSION_KEY) === 'true') {
        return;
      }
    } catch {
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setCanAutoInstall(true);
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanAutoInstall(false);
      try {
        window.localStorage.setItem(SHORTCUT_DONE_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
      setOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Wait briefly so we don't overlap the first-time Quick Tour tutorial
    const timer = setInterval(() => {
      try {
        if (window.localStorage.getItem(SHORTCUT_DONE_KEY) === 'true') {
          clearInterval(timer);
          return;
        }
        if (window.sessionStorage.getItem(SHORTCUT_SNOOZE_SESSION_KEY) === 'true') {
          clearInterval(timer);
          return;
        }
        if (window.localStorage.getItem(TUTORIAL_DONE_KEY) === 'true') {
          setOpen(true);
          clearInterval(timer);
        }
      } catch {
        clearInterval(timer);
      }
    }, 800);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      clearInterval(timer);
    };
  }, []);

  function markShortcutDone() {
    try {
      window.localStorage.setItem(SHORTCUT_DONE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
    setShowInstructions(false);
  }

  function handleRemindLater() {
    try {
      window.sessionStorage.setItem(SHORTCUT_SNOOZE_SESSION_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
    setShowInstructions(false);
  }

  async function handleSetup() {
    const promptEvent = deferredPromptRef.current;
    if (promptEvent) {
      setInstalling(true);
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === 'accepted') {
          markShortcutDone();
        } else {
          setShowInstructions(true);
        }
      } catch {
        setShowInstructions(true);
      } finally {
        deferredPromptRef.current = null;
        setInstalling(false);
      }
      return;
    }

    setShowInstructions(true);
  }

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs animate-backdrop-in">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5E7EB] shadow-2xl p-6 space-y-5 text-[#111827] animate-modal-in">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#C4F468] text-[#111827] flex items-center justify-center">
            <MonitorDown className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={handleRemindLater}
            aria-label="Remind me later"
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#6B7280]">
            Quick Access
          </p>
          <h3 className="text-xl font-bold text-[#111827]">
            Add Shortcut to Desktop
          </h3>
          {showInstructions ? (
            <div className="text-sm text-[#4B5563] space-y-2 leading-relaxed pt-1">
              <p className="font-medium text-[#111827]">
                Follow these quick steps to add InvoCo to your desktop:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#4B5563]">
                <li>
                  <strong>Chrome / Edge:</strong> Click the <strong>Install InvoCo</strong> icon on the right side of the address bar (or menu <strong>⋮ → Cast, save, and share → Install page as app</strong>).
                </li>
                <li>
                  <strong>Mac Safari:</strong> Click <strong>File → Add to Dock</strong>.
                </li>
                <li>
                  <strong>iPhone / Android:</strong> Tap <strong>Share → Add to Home Screen</strong>.
                </li>
              </ul>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Install InvoCo as a standalone shortcut on your desktop or home screen so you can open it in one click like a native app.
              </p>
              {canAutoInstall && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#047857] bg-[#ECFDF5] border border-[#D1FAE5] px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                  One-click automatic install ready
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#EFEFED]">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemindLater}
            className="text-[#6B7280] hover:text-[#111827]"
          >
            Remind Me Later
          </Button>
          {showInstructions ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={markShortcutDone}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Done, Shortcut Added</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={installing}
              onClick={handleSetup}
            >
              <span>Setup</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

