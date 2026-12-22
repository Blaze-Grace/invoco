import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DocumentsSettingsPage() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Documents</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Default storage vault limits, portal visibility rules, and print boilerplate.
        </p>
      </div>
      <div className="border-b border-[#EFEFED]" />

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
            <p className="text-xs font-semibold text-[#111827]">Private Storage Bucket</p>
            <p className="text-xs font-mono text-[#6B7280] mt-1">invoco-documents (10 MB max per file)</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
            <p className="text-xs font-semibold text-[#111827]">Signed URL Expiration</p>
            <p className="text-xs font-mono text-[#6B7280] mt-1">60 seconds (owner or verified portal token)</p>
          </div>
        </div>
        <Link href="/documents">
          <Button size="sm" variant="secondary">Open Documents Vault →</Button>
        </Link>
      </div>
    </div>
  );
}

