'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { acceptWorkspaceInviteAction } from '@/actions/parity';
import { createClient } from '@/lib/supabase/client';
import { InvoCoLogo } from '@/components/brand/InvoCoLogo';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export function AcceptInviteClient({
  token,
  workspaceName,
  member,
  mode,
}: {
  token: string;
  workspaceName: string;
  member: {
    invited_email: string;
    full_name?: string | null;
    role: string;
  };
  mode: 'demo' | 'live';
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(member.full_name || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      let joinedUserId: string | null = null;

      if (mode === 'live') {
        const supabase = createClient();
        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: member.invited_email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/invite/${token}`,
          },
        });

        if (signUpErr && signUpErr.message.toLowerCase().includes('already registered')) {
          const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
            email: member.invited_email,
            password,
          });
          if (signInErr) {
            setErrorMsg(
              'This email already has an account. Enter your existing password or click "Accept with Google".'
            );
            setLoading(false);
            return;
          }
          joinedUserId = signInData.user?.id ?? null;
        } else if (signUpErr) {
          setErrorMsg(signUpErr.message);
          setLoading(false);
          return;
        } else {
          joinedUserId = signUpData.user?.id ?? null;
        }
      }

      const res = await acceptWorkspaceInviteAction({
        token,
        full_name: fullName.trim() || member.invited_email.split('@')[0],
        user_id: joinedUserId,
      });

      if (!res.ok) {
        setErrorMsg(res.error || 'Could not accept invitation.');
        setLoading(false);
        return;
      }

      setAccepted(true);
      toast({ title: `Joined ${workspaceName}`, tone: 'success' });
      setTimeout(() => {
        window.location.assign('/dashboard');
      }, 800);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to join workspace');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F4F5F7]">
      <GlassCard variant="elevated" accentTop className="w-full max-w-md p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <InvoCoLogo />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#D1FAE5] text-[#047857] text-xs font-medium mt-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Workspace Invitation
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] pt-1">
            Join {workspaceName}
          </h1>
          <p className="text-xs text-[#6B7280]">
            You&apos;ve been invited as{' '}
            <span className="font-semibold uppercase text-[#4338CA]">{member.role}</span> for{' '}
            <span className="font-mono text-[#111827]">{member.invited_email}</span>
          </p>
        </div>

        {accepted ? (
          <div className="p-5 rounded-2xl bg-[#ECFDF5] border border-[#D1FAE5] text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-[#047857] mx-auto" />
            <p className="text-sm font-bold text-[#047857]">Invitation Accepted!</p>
            <p className="text-xs text-[#065F46]">Redirecting you to the workspace...</p>
          </div>
        ) : (
          <>
            <GoogleSignInButton
              label="Accept with Google"
              next={`/invite/${token}`}
              onError={setErrorMsg}
            />

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-[#E5E7EB]" />
              <span className="mx-3 text-[11px] font-mono uppercase tracking-wider text-[#9CA3AF]">
                or set password
              </span>
              <div className="flex-grow border-t border-[#E5E7EB]" />
            </div>

            <form onSubmit={handleAccept} className="space-y-4">
              <div>
                <Label htmlFor="invite-name">Your Full Name *</Label>
                <Input
                  id="invite-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                />
              </div>

              <div>
                <Label htmlFor="invite-email">Invited Email</Label>
                <Input
                  id="invite-email"
                  disabled
                  value={member.invited_email}
                  className="bg-[#F9FAFB] font-mono text-xs"
                />
              </div>

              <div>
                <Label htmlFor="invite-password">Create Password (min 6 characters)</Label>
                <Input
                  id="invite-password"
                  type="password"
                  required={mode === 'live'}
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {errorMsg && (
                <p className="text-xs text-[#BE123C] bg-[#FFF1F2] border border-[#FFE4E6] rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <Button type="submit" size="lg" loading={loading} className="w-full">
                <span>Accept & Join Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>

            <div className="pt-3 border-t border-[#EFEFED] text-center text-xs text-[#6B7280]">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-[#111827] hover:underline">
                Sign in
              </Link>
            </div>
          </>
        )}
      </GlassCard>
    </div>
  );
}

