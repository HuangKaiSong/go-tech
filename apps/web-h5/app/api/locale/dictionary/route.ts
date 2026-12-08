import { type NextRequest, NextResponse } from 'next/server';
import z from 'zod';
import { requireFeedbackAdmin } from '@/app/api/feedback/features/admin/auth';
import { withRuntimeScope } from '@/db';
import { locales } from '@/i18n/config';
import { captureServerRouteError } from '@/lib/browser-monitor/server';
import { loadLocales, updateLocales } from '@/locales';

const localeUpdates = z.partialRecord(z.enum(locales), z.record(z.string(), z.json()));

export const GET = withRuntimeScope(async () => {
  return NextResponse.json(loadLocales(), { headers: { 'Cache-Control': 'no-store' } });
});

export const POST = withRuntimeScope(async (request: NextRequest) => {
  const auth = await requireFeedbackAdmin(request);
  if (auth.response) return auth.response;

  const body: unknown = await request.json().catch(() => undefined);
  const parsed = localeUpdates.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid locale dictionary update' }, { status: 400 });
  }

  try {
    await updateLocales(parsed.data);
    return new Response(null, { status: 204 });
  } catch (error) {
    await captureServerRouteError(error, request);
    return NextResponse.json({ error: 'Failed to save locale dictionary' }, { status: 500 });
  }
});
