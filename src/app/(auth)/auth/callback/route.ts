import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hashPortalToken } from '@/lib/tokens';
import { ACTIVE_WORKSPACE_COOKIE } from '@/lib/workspace-context';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';
  const safeNext = next.startsWith('/') ? next : '/dashboard';

  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  const baseUrl = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : process.env.NEXT_PUBLIC_APP_URL || origin;

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { data: exchangeData, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      let targetPath = safeNext;
      let joinedWorkspaceId: string | null = null;

      // If arriving from a team invite link, link this user_id to the shared workspace.
      const inviteMatch = safeNext.match(/^\/invite\/([A-Za-z0-9_-]+)/);
      const user = exchangeData?.user ?? exchangeData?.session?.user;
      if (inviteMatch && user) {
        const rawToken = inviteMatch[1];
        const admin = createAdminClient();
        const tokenHash = hashPortalToken(rawToken);
        const { data: member } = await admin
          .from('workspace_members')
          .select('id, workspace_id, status')
          .eq('invite_token_hash', tokenHash)
          .in('status', ['invited', 'active'])
          .maybeSingle();

        if (member) {
          await admin
            .from('workspace_members')
            .update({
              user_id: user.id,
              full_name:
                (user.user_metadata?.full_name as string | undefined) ||
                user.email?.split('@')[0] ||
                null,
              status: 'active',
              invite_token_hash: null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', member.id);

          joinedWorkspaceId = member.workspace_id;
          targetPath = '/dashboard';
        }
      }

      const response = NextResponse.redirect(`${baseUrl}${targetPath}`);
      if (joinedWorkspaceId) {
        response.cookies.set(ACTIVE_WORKSPACE_COOKIE, joinedWorkspaceId, {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 90,
        });
      }
      return response;
    }
  }

  return NextResponse.redirect(`${baseUrl}/dashboard`);
}
