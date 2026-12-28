import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hashPortalToken } from '@/lib/tokens';
import { ACTIVE_WORKSPACE_COOKIE } from '@/lib/workspace-context';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const oauthError = searchParams.get('error');

  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  const baseUrl = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : process.env.NEXT_PUBLIC_APP_URL || origin;

  if (oauthError || !code || !state) {
    return NextResponse.redirect(`${baseUrl}/login?error=Google+sign-in+cancelled`);
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get('invoco_oauth_state')?.value;
  const rawNonce = cookieStore.get('invoco_oauth_nonce')?.value;
  const savedNext = cookieStore.get('invoco_oauth_next')?.value ?? '/dashboard';
  const safeNext = savedNext.startsWith('/') ? savedNext : '/dashboard';

  if (!savedState || savedState !== state || !rawNonce) {
    return NextResponse.redirect(`${baseUrl}/login?error=Invalid+OAuth+state`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/login?error=Google+OAuth+credentials+missing`);
  }

  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenJson = (await tokenRes.json()) as { id_token?: string; error_description?: string };
    if (!tokenRes.ok || !tokenJson.id_token) {
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent(tokenJson.error_description || 'Failed+to+exchange+Google+token')}`
      );
    }

    const supabase = await createServerSupabaseClient();
    const { data: authData, error: authErr } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: tokenJson.id_token,
      nonce: rawNonce,
    });

    if (authErr) {
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent(authErr.message)}`
      );
    }

    let targetPath = safeNext;
    let joinedWorkspaceId: string | null = null;

    const inviteMatch = safeNext.match(/^\/invite\/([A-Za-z0-9_-]+)/);
    const user = authData?.user ?? authData?.session?.user;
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
    response.cookies.delete('invoco_oauth_state');
    response.cookies.delete('invoco_oauth_nonce');
    response.cookies.delete('invoco_oauth_next');

    if (joinedWorkspaceId) {
      response.cookies.set(ACTIVE_WORKSPACE_COOKIE, joinedWorkspaceId, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 90,
      });
    }

    return response;
  } catch (err) {
    console.error('[google-oauth-callback]', err);
    return NextResponse.redirect(`${baseUrl}/login?error=Google+sign-in+failed`);
  }
}
