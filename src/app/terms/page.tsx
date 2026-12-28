import type { Metadata } from 'next';
import Link from 'next/link';
import { InvoCoLogo } from '@/components/brand/InvoCoLogo';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for InvoCo by ACROSS.',
};

export default function TermsOfServicePage() {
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
          <h1 className="text-2xl font-bold tracking-tight">Terms of Service</h1>
          <p className="text-xs text-[#6B7280] font-mono">InvoCo by ACROSS · Last updated December 2026</p>
        </div>

        <section className="space-y-4 text-sm text-[#4B5563] leading-relaxed">
          <p>
            By accessing or using <strong>InvoCo by ACROSS</strong>, you agree to these Terms of Service.
          </p>

          <div>
            <h2 className="font-bold text-[#111827] mb-1">1. Acceptable Use</h2>
            <p>
              You agree to use InvoCo only for lawful client management, project tracking, change order approvals, and invoicing. You are responsible for the accuracy of invoices, contracts, and tax details you issue to clients.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-[#111827] mb-1">2. Account Security</h2>
            <p>
              You are responsible for safeguarding your login credentials and any shareable portal, change request, or team invitation links you generate.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-[#111827] mb-1">3. Service Availability</h2>
            <p>
              InvoCo is provided on an &ldquo;as is&rdquo; basis. We strive for reliable uptime and data protection, and we recommend exporting backups of your financial ledgers periodically.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
