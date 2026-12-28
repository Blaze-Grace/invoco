'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Eye, EyeOff, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AuthShell } from '@/components/auth/auth-shell';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function LoginPage() {
  const router = useRouter();
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const err = new URLSearchParams(window.location.search).get('error');
      if (err) setErrorMsg(err);
    } catch {
      // Ignore
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!url || url === 'https://your-project.supabase.co') {
        router.push('/dashboard');
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setErrorMsg(error.message);
      } else {
        window.location.assign('/dashboard');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Log in">
      <GoogleSignInButton label="Continue with Google" onError={setErrorMsg} />

      {!showEmailForm ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => setShowEmailForm(true)}
          className="w-full bg-white hover:bg-[#F9FAFB] border-[#E5E7EB] text-[#111827] font-semibold"
        >
          <Mail className="w-4 h-4 text-[#6B7280]" />
          <span>Sign in with email &amp; password</span>
        </Button>
      ) : (
        <form
          onSubmit={handleLogin}
          className="space-y-3.5 pt-2 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB]/70 p-4 animate-page-enter"
        >
          <div>
            <Label htmlFor="email">Work Email</Label>
            <Input
              id="email"
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="founder@across.studio"
            />
          </div>

          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111827] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" loading={loading} className="w-full">
            <span>Sign In to Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="pt-2 text-center text-xs text-[#6B7280]">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-[#169195] font-semibold hover:underline">
          Sign up
        </Link>
      </div>
    </AuthShell>
  );
}
