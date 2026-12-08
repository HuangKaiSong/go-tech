import fs from 'node:fs';
import path from 'node:path';
import { getTranslationsDirectory, isMissingFile, writeFileAtomically } from '@/app/lib/translation/storage';
import { enqueueWrite } from '@/app/lib/translation/write-queue';
import { type Locale, locales } from '@/i18n/config';

type Messages = Record<string, unknown>;
type LocaleUpdates = Partial<Record<Locale, Messages>>;

const cache = new Map<string, { ctime: number; data: Messages; mtime: number }>();

function overridePath(locale: Locale) {
  return path.join(getTranslationsDirectory(), 'locales', locale, 'index.json');
}

function isMessageObject(value: unknown): value is Messages {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readMessages(file: string): Messages {
  const stat = fs.statSync(file);
  const cached = cache.get(file);
  if (cached?.mtime === stat.mtimeMs && cached.ctime === stat.ctimeMs) return cached.data;

  const data: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isMessageObject(data)) throw new TypeError('Locale dictionary must contain a JSON object');

  cache.set(file, { data, mtime: stat.mtimeMs, ctime: stat.ctimeMs });
  return data;
}

function readOverrides(file: string): Messages {
  try {
    return readMessages(file);
  } catch (error) {
    if (isMissingFile(error)) {
      cache.delete(file);
      return {};
    }
    throw error;
  }
}

function mergeMessages(base: Messages, overrides: Messages): Messages {
  const changes = Object.entries(overrides).map(([key, value]) => {
    const original = Object.hasOwn(base, key) ? base[key] : undefined;
    return [key, isMessageObject(original) && isMessageObject(value) ? mergeMessages(original, value) : value];
  });
  return { ...base, ...Object.fromEntries(changes) };
}

export function loadLocale(locale: Locale): Messages {
  const base = readMessages(path.join(process.cwd(), 'locales', locale, 'index.json'));

  try {
    return mergeMessages(base, readOverrides(overridePath(locale)));
  } catch (error) {
    console.error(`Failed to read locale overrides for ${locale}:`, error);
    return base;
  }
}

export function loadLocales() {
  return Object.fromEntries(locales.map(locale => [locale, loadLocale(locale)]));
}

export function updateLocales(updates: LocaleUpdates): Promise<void> {
  return enqueueWrite(async () => {
    const files = locales.flatMap(locale => {
      const update = updates[locale];
      if (!update || Object.keys(update).length === 0) return [];

      const file = overridePath(locale);
      const content = mergeMessages(readOverrides(file), update);
      return [{ file, content }];
    });

    const results = await Promise.allSettled(
      files.map(async ({ content, file }) => {
        await writeFileAtomically(file, `${JSON.stringify(content, null, 2)}\n`);
        cache.delete(file);
      })
    );
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  });
}
