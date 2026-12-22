import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { getWorkspaceInviteByToken } from '@/actions/parity';
import { AcceptInviteClient } from '@/components/team/accept-invite-client';

export const metadata: Metadata = {
  title: 'Team Invitation',
  robots: { index: false, follow: false },
};

export default async function TeamInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await getWorkspaceInviteByToken(token);

  if (!invite.valid || !invite.workspace) {
    return (
      <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-2xl shadow-sm p-8 text-center space-y-3">
          <div className="w-11 h-11 mx-auto rounded-full bg-[#FFF1F2] border border-[#FFE4E6] flex items-center justify-center text-[#BE123C]">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-[#111827]">
            Invitation Link Invalid or Expired
          </h1>
          <p className="text-xs text-[#6B7280] leading-relaxed">
            This team invitation has already been used or revoked. Ask your workspace admin to generate a fresh invite link.
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              Go to Sign In →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AcceptInviteClient
      token={token}
      workspaceName={invite.workspace.brand_name || invite.workspace.name || 'InvoCo Workspace'}
      member={invite.member}
      mode={invite.mode}
    />
  );
}

