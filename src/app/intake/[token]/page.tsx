import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { hashPortalToken } from '@/lib/tokens';
import { GlassCard } from '@/components/ui/glass-card';
import { IntakeFormClient } from '@/components/wireframe/intake-form-client';
import { AlertCircle } from 'lucide-react';

export default async function PublicIntakePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let brandName = 'ACROSS / Discord Studio';
  let enabled = false;

  if (!isSupabaseConfigured()) {
    enabled = token === 'demo-intake';
  } else {
    const admin = createAdminClient();
    const tokenHash = hashPortalToken(token);
    const { data: ws } = await admin
      .from('workspaces')
      .select('brand_name, intake_enabled')
      .eq('intake_token_hash', tokenHash)
      .eq('intake_enabled', true)
      .maybeSingle();

    if (ws) {
      enabled = true;
      brandName = ws.brand_name;
    }
  }

  if (!enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <GlassCard variant="elevated" className="max-w-md w-full p-8 text-center space-y-3 border-slate-200">
          <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
          <h1 className="text-lg font-semibold text-slate-900">Intake Form Unavailable</h1>
          <p className="text-xs text-slate-600">
            This project intake link is disabled or invalid.
          </p>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 max-w-2xl mx-auto">
      <IntakeFormClient token={token} brandName={brandName} />
    </div>
  );
}

