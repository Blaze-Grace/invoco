import { NextRequest, NextResponse } from 'next/server';
import { processDailyReminders } from '@/lib/reminders';

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  const cronHeader = request.headers.get('x-cron-secret');

  // Fail closed when CRON_SECRET is missing or mismatched
  if (!secret) {
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 401 });
  }

  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : cronHeader?.trim();

  if (token !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const summary = await processDailyReminders();
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Reminder job failed' },
      { status: 500 }
    );
  }
}
