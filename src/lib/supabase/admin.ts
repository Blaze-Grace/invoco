import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase Service Role client.
 * Bypasses RLS strictly for verified server-side operations:
 * - Token-verified public Client Portal reads/writes
 * - Daily reminder cron job
 * - Signed Storage URL generation after ownership/token check
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url === 'https://your-project.supabase.co') {
    throw new Error('Supabase admin credentials are not configured.');
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anon &&
      url !== 'https://your-project.supabase.co' &&
      anon !== 'your-anon-key'
  );
}

