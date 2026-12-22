'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  LogOut,
  Laptop,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-700' };
  if (score === 2) return { score, label: 'Fair', color: 'bg-amber-400', text: 'text-amber-700' };
  if (score === 3) return { score, label: 'Good', color: 'bg-blue-500', text: 'text-blue-700' };
  return { score, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-700' };
}

export default function SecuritySettingsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signOutAllOpen, setSignOutAllOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const passwordsMatch = !confirmPassword || password === confirmPassword;

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast({ title: 'Password must be at least 8 characters', tone: 'error' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: 'Passwords do not match', tone: 'error' });
      return;
    }

    setSaving(true);
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!url || url === 'https://your-project.supabase.co') {
        toast({ title: 'Demo mode: password update simulated', tone: 'info' });
        setPassword('');
        setConfirmPassword('');
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast({ title: 'Update failed', description: error.message, tone: 'error' });
      } else {
        toast({ title: 'Password updated successfully', tone: 'success' });
        setPassword('');
        setConfirmPassword('');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut(scope: 'local' | 'global') {
    setSigningOut(true);
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!url || url === 'https://your-project.supabase.co') {
        toast({ title: 'Signed out (Demo mode)', tone: 'info' });
        setSignOutAllOpen(false);
        router.push('/login');
        return;
      }
      const supabase = createClient();
      await supabase.auth.signOut({ scope });
      toast({
        title: scope === 'global' ? 'Signed out of all devices' : 'Signed out',
        tone: 'success',
      });
      setSignOutAllOpen(false);
      router.push('/login');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Security</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Protect your account with a strong password, manage connected sign-in methods, and control active sessions.
        </p>
      </div>

      <div className="border-b border-[#EFEFED]" />

      {/* Security Posture Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard className="p-4 !bg-[#D8CEFF] !border-[#C7B8FF] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <ShieldCheck className="w-4 h-4" />
            <span>Sign-In Protection</span>
          </div>
          <p className="text-sm font-bold text-[#111827]">Google & Email Auth</p>
          <p className="text-[11px] text-[#111827]/70">Encrypted session cookies</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#8CE6B4] !border-[#73DB9F] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <Lock className="w-4 h-4" />
            <span>Client Links</span>
          </div>
          <p className="text-sm font-bold text-[#111827]">SHA-256 Token Hashing</p>
          <p className="text-[11px] text-[#111827]/70">Portal & change-order links</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#BBD5FF] !border-[#A3C4FF] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <Laptop className="w-4 h-4" />
            <span>Current Session</span>
          </div>
          <p className="text-sm font-bold text-[#111827]">Active & Verified</p>
          <p className="text-[11px] text-[#111827]/70">This browser window</p>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Change Password Card */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#111827]">Change Password</h3>
              <p className="text-xs text-[#6B7280]">
                Use at least 8 characters with numbers or symbols.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordUpdate} className="space-y-4 pt-1">
            <div>
              <Label htmlFor="new-password">New Password</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2.5 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          strength.score >= step ? strength.color : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-[11px] font-semibold ${strength.text}`}>
                    Password strength: {strength.label}
                  </p>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
              {!passwordsMatch && (
                <p className="text-[11px] text-[#BE123C] mt-1">
                  Passwords do not match.
                </p>
              )}
            </div>

            <Button
              type="submit"
              loading={saving}
              disabled={!password || !passwordsMatch}
            >
              Update Password
            </Button>
          </form>
        </GlassCard>

        {/* Right Stack: Sign-In Methods + Sessions */}
        <div className="space-y-5">
          <GlassCard className="p-6 space-y-3.5">
            <h3 className="text-base font-bold text-[#111827]">Connected Sign-In Methods</h3>
            <div className="divide-y divide-[#EFEFED] text-xs">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#111827]">Google Sign-In</p>
                  <p className="text-[#6B7280]">Sign in quickly using your Google account</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#047857] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Enabled
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#111827]">Email & Password</p>
                  <p className="text-[#6B7280]">Standard workspace credentials</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#047857] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Enabled
                </span>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#111827]">Active Sessions</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                If you left your workspace open on another computer, sign out everywhere immediately.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={signingOut}
                onClick={() => handleSignOut('local')}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out This Device
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => setSignOutAllOpen(true)}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out All Devices
              </Button>
            </div>
          </GlassCard>
        </div>
      </div>

      <ConfirmDialog
        open={signOutAllOpen}
        onClose={() => setSignOutAllOpen(false)}
        onConfirm={() => handleSignOut('global')}
        title="Sign out of all devices?"
        description="This will end your active session on this browser and every other device where you are signed in."
        confirmLabel="Sign Out Everywhere"
        variant="danger"
        loading={signingOut}
      />
    </div>
  );
}
