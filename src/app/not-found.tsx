import Link from 'next/link';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F5F7]">
      <GlassCard variant="elevated" accentTop className="max-w-md w-full p-8 text-center space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-slate-400">404 · Not Found</p>
        <h1 className="text-xl font-bold text-slate-900">Page or Record Not Found</h1>
        <p className="text-xs text-slate-500">
          The requested resource does not exist or you do not have permission to view it.
        </p>
        <div className="pt-2">
          <Link href="/dashboard">
            <Button size="sm">Return to Dashboard</Button>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
