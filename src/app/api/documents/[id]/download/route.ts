import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { hashPortalToken, isTokenExpired } from '@/lib/tokens';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const { id } = await context.params;
  const portalToken = request.nextUrl.searchParams.get('token');
  const admin = createAdminClient();

  let authorizedDoc: { storage_path: string; file_name: string } | null = null;

  if (portalToken) {
    const tokenHash = hashPortalToken(portalToken);
    const { data: client } = await admin
      .from('clients')
      .select('id, portal_token_expires_at')
      .eq('portal_token_hash', tokenHash)
      .maybeSingle();

    if (!client || isTokenExpired(client.portal_token_expires_at)) {
      return NextResponse.json({ error: 'Invalid or expired portal token' }, { status: 401 });
    }

    const { data: doc } = await admin
      .from('documents')
      .select('storage_path, file_name')
      .eq('id', id)
      .eq('client_id', client.id)
      .eq('visible_in_portal', true)
      .maybeSingle();

    authorizedDoc = doc;
  } else {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: doc } = await supabase
      .from('documents')
      .select('storage_path, file_name')
      .eq('id', id)
      .maybeSingle();

    authorizedDoc = doc;
  }

  if (!authorizedDoc) {
    return NextResponse.json({ error: 'Document not found or access denied' }, { status: 404 });
  }

  const { data: signed, error: signErr } = await admin.storage
    .from('invoco-documents')
    .createSignedUrl(authorizedDoc.storage_path, 60);

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signErr?.message || 'Could not generate signed URL' },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}

