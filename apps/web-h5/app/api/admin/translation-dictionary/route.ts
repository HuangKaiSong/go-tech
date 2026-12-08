import { type NextRequest, NextResponse } from 'next/server';
import z from 'zod';
import { requireFeedbackAdmin } from '@/app/api/feedback/features/admin/auth';
import { clearCache } from '@/app/lib/translation/cache';
import { loadDB, updateDB } from '@/app/lib/translation/loader';
import { withRuntimeScope } from '@/db';
import { type Locale, locales } from '@/i18n/config';
import { captureServerRouteError } from '@/lib/browser-monitor/server';
import { loadLocale, updateLocales } from '@/locales';

type Translations = Partial<Record<Locale, string>>;
type Entry = {
  dictionary: 'dynamic' | 'next-intl';
  key: string;
  source?: string;
  translations: Translations;
};

const saveSchema = z.object({
  dictionary: z.enum(['dynamic', 'next-intl']),
  key: z.string().min(1),
  translations: z
    .partialRecord(
      z.enum(locales),
      z.string().refine(value => value.trim().length > 0)
    )
    .refine(translations => Object.keys(translations).length > 0)
});
const noStore = { 'Cache-Control': 'no-store' };

function dynamicEntry(key: string, source: string, values: Record<string, string>): Entry {
  const translations: Translations = {};
  for (const locale of locales) {
    const value = values[locale] ?? (locale === 'zh-hk' ? values.hk : undefined);
    if (typeof value === 'string') translations[locale] = value;
  }
  return { dictionary: 'dynamic', key, source, translations };
}

function localeEntries() {
  const entries = new Map<string, Entry>();

  function collectMessages(messages: object, locale: Locale, prefix = '') {
    const values: [string, unknown][] = Object.entries(messages);
    for (const [name, message] of values) {
      const key = prefix ? `${prefix}.${name}` : name;
      if (typeof message === 'string') {
        const entry = entries.get(key) ?? { dictionary: 'next-intl', key, translations: {} };
        entry.translations[locale] = message;
        entries.set(key, entry);
      } else if (message && typeof message === 'object' && !Array.isArray(message)) {
        collectMessages(message, locale, key);
      }
    }
  }

  for (const locale of locales) collectMessages(loadLocale(locale), locale);
  return entries;
}

function searchScore(entry: Entry, query: string) {
  const key = entry.key.toLowerCase();
  if (key === query) return 3;
  const values = [entry.source ?? '', ...Object.values(entry.translations)].map(value => value.toLowerCase());
  if (values.includes(query)) return 2;
  return key.includes(query) || values.some(value => value.includes(query)) ? 1 : 0;
}

export const GET = withRuntimeScope(async (request: NextRequest) => {
  const auth = await requireFeedbackAdmin(request);
  if (auth.response) return auth.response;

  const query = request.nextUrl.searchParams.get('q')?.trim().toLowerCase();
  if (!query) return NextResponse.json({ error: '請輸入搜尋詞' }, { status: 400 });

  try {
    const dynamic = Object.entries(await loadDB()).map(([key, entry]) =>
      dynamicEntry(key, entry.source, entry.translations)
    );
    const results = [...dynamic, ...localeEntries().values()]
      .map(entry => ({ entry, score: searchScore(entry, query) }))
      .filter(result => result.score > 0)
      .toSorted((a, b) => b.score - a.score)
      .map(result => result.entry);
    return NextResponse.json({ results }, { headers: noStore });
  } catch (error) {
    await captureServerRouteError(error, request);
    return NextResponse.json({ error: '搜尋詞條失敗' }, { status: 500 });
  }
});

class EntryNotFound extends Error {}

async function saveDynamic(key: string, translations: Translations) {
  let saved: Entry | undefined;
  await updateDB(db => {
    if (!Object.hasOwn(db, key)) throw new EntryNotFound();
    const entry = db[key];
    Object.assign(entry.translations, translations);
    if (translations['zh-hk'] !== undefined) Object.assign(entry.translations, { hk: translations['zh-hk'] });
    entry.updatedAt = Date.now();
    saved = dynamicEntry(key, entry.source, entry.translations);
    return db;
  });
  clearCache();
  return saved;
}

async function saveLocale(key: string, translations: Translations) {
  const entry = localeEntries().get(key);
  if (!entry) throw new EntryNotFound();

  const keys = key.split('.');
  const updates = Object.fromEntries(
    Object.entries(translations).map(([locale, value]) => [
      locale,
      keys.reduceRight<unknown>((message, name) => ({ [name]: message }), value)
    ])
  );
  await updateLocales(updates);
  return { ...entry, translations: { ...entry.translations, ...translations } };
}

export const POST = withRuntimeScope(async (request: NextRequest) => {
  const auth = await requireFeedbackAdmin(request);
  if (auth.response) return auth.response;

  const body: unknown = await request.json().catch(() => undefined);
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: '請選擇詞條並填寫有效的譯文' }, { status: 400 });

  const { dictionary, key, translations } = parsed.data;
  try {
    const entry = await (dictionary === 'dynamic' ? saveDynamic(key, translations) : saveLocale(key, translations));
    return NextResponse.json({ entry }, { headers: noStore });
  } catch (error) {
    if (error instanceof EntryNotFound) return NextResponse.json({ error: '找不到詞條，請重新搜尋' }, { status: 404 });
    await captureServerRouteError(error, request);
    return NextResponse.json({ error: '保存詞條失敗' }, { status: 500 });
  }
});
