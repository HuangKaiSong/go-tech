import z from 'zod';
import { getStoredToken } from '@/hooks/use-auth';

export const languages = [
  { code: 'zh-cn', label: '簡體中文' },
  { code: 'zh-hk', label: '繁體中文' },
  { code: 'en-us', label: '英文' }
] as const;

const entrySchema = z.object({
  dictionary: z.enum(['dynamic', 'next-intl']),
  key: z.string(),
  source: z.string().optional(),
  translations: z.partialRecord(z.enum(languages.map(({ code }) => code)), z.string())
});

export type DictionaryEntry = z.infer<typeof entrySchema>;
export type TranslationChanges = DictionaryEntry['translations'];
export type DictionarySave = Pick<DictionaryEntry, 'dictionary' | 'key' | 'translations'>;

const endpoint = '/h5-hook/api/admin/translation-dictionary';

async function request(path: string, errorMessage: string, init?: RequestInit): Promise<unknown> {
  const token = getStoredToken()?.replace(/^Bearer\s+/i, '');
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });
  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = z.object({ error: z.string().optional(), message: z.string().optional() }).safeParse(data);
    throw new Error(error.data?.error ?? error.data?.message ?? errorMessage);
  }
  return data;
}

export async function searchDictionary(query: string, signal: AbortSignal) {
  const params = new URLSearchParams({ q: query });
  const data = await request(`${endpoint}?${params}`, '搜尋詞條失敗', { signal });
  return z.object({ results: z.array(entrySchema) }).parse(data).results;
}

export async function saveDictionary(entry: DictionarySave) {
  const data = await request(endpoint, '保存詞條失敗', {
    body: JSON.stringify(entry),
    method: 'POST'
  });
  return z.object({ entry: entrySchema }).parse(data).entry;
}
