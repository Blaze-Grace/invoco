import type { Metadata } from 'next';
import Link from 'next/link';
import { InvoCoLogo } from '@/components/brand/InvoCoLogo';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for InvoCo by ACROSS.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F4F5F7] py-10 px-4 sm:px-6 text-[#111827]">
      <article className="max-w-3xl mx-auto bg-white border border-[#E5E7EB] rounded-2xl shadow-sm p-8 sm:p-10 space-y-6">
        <div className="flex items-center justify-between border-b border-[#EFEFED] pb-5">
          <InvoCoLogo />
          <Link href="/login" className="text-xs font-semibold text-[#4F46E5] hover:underline">
            Back to Sign In
          </Link>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-[#6B7280] font-mono">InvoCo by ACROSS · Last updated December 2026</p>
        </div>

        <section className="space-y-4 text-sm text-[#4B5563] leading-relaxed">
          <p>
            <strong>InvoCo by ACROSS</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) respects your privacy. This policy explains what information we collect when you use InvoCo and how we protect it.
          </p>

          <div>
            <h2 className="font-bold text-[#111827] mb-1">1. Information We Collect</h2>
            <p>
              When you sign in with Google or email/password, we collect your name, email address, and profile metadata solely to authenticate your account and create your workspace. You may also store client details, project milestones, change requests, invoices, and uploaded documents inside your private workspace.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-[#111827] mb-1">2. How We Use Your Data</h2>
            <p>
              Your data is used strictly to provide workspace functionality—managing clients, sending invoices, tracking change requests, and generating secure token-protected client links. We do not sell, rent, or trade your personal information.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-[#111827] mb-1">3. Security & Storage</h2>
            <p>
              Workspace data is stored in Supabase PostgreSQL with Row Level Security (RLS) so each owner only accesses their own records. Public client links use SHA-256 hashed tokens, and uploaded files are stored in a private bucket served through short-lived signed URLs.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-[#111827] mb-1">4. Your Rights</h2>
            <p>
              You may update or delete your workspace records, revoke client portal links, or sign out of all devices anytime from your Settings page.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
