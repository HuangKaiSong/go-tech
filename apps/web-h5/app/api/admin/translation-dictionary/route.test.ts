import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { requireFeedbackAdmin } from '@/app/api/feedback/features/admin/auth';
import { loadDB, updateDB } from '@/app/lib/translation/loader';
import type { TranslationDB } from '@/app/lib/translation/types';
import { GET, POST } from './route';

vi.mock('@/db', () => ({ withRuntimeScope: (handler: unknown) => handler }));
vi.mock('@/app/api/feedback/features/admin/auth', () => ({ requireFeedbackAdmin: vi.fn() }));
vi.mock('@/app/lib/translation/loader', () => ({ loadDB: vi.fn(), updateDB: vi.fn() }));
vi.mock('@/lib/browser-monitor/server', () => ({ captureServerRouteError: vi.fn() }));

const key = 'Account.loginPage.welcome';
const url = 'http://localhost/api/admin/translation-dictionary';
let db: TranslationDB;
let directory: string;

beforeEach(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'h5-admin-dictionary-'));
  vi.stubEnv('H5_TRANSLATIONS_DIR', directory);
  vi.mocked(requireFeedbackAdmin).mockResolvedValue({ admin: { id: 1 } });
  db = {
    [key]: { source: '原文', translations: { 'en-us': 'Welcome back', 'zh-cn': '简体', 'zh-hk': '繁體' }, updatedAt: 1 }
  };
  vi.mocked(loadDB).mockImplementation(async () => db);
  vi.mocked(updateDB).mockImplementation(async update => {
    db = update(db);
  });
});

afterEach(async () => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  await fs.rm(directory, { recursive: true, force: true });
});

function save(dictionary: string, translations: Record<string, string>, target = key) {
  return POST(
    new NextRequest(url, { method: 'POST', body: JSON.stringify({ dictionary, key: target, translations }) })
  );
}

it('returns both records when the text and key are identical, and also searches the source text and key', async () => {
  const query = new URLSearchParams({ q: 'Welcome back' });
  const response = await GET(new NextRequest(`${url}?${query}`));
  expect((await response.json()).results).toEqual([
    expect.objectContaining({ dictionary: 'dynamic', key }),
    expect.objectContaining({ dictionary: 'next-intl', key })
  ]);

  const bySource = await GET(new NextRequest(`${url}?${new URLSearchParams({ q: '原文' })}`));
  expect((await bySource.json()).results).toContainEqual(expect.objectContaining({ dictionary: 'dynamic', key }));
  const byKey = await GET(new NextRequest(`${url}?${new URLSearchParams({ q: key })}`));
  expect((await byKey.json()).results).toHaveLength(2);
});

it('updates the chosen dictionary and submitted languages only', async () => {
  const jsonFile = path.join(directory, 'locales', 'en-us', 'index.json');
  const localeResponse = await save('next-intl', { 'en-us': 'New page title' });
  expect(localeResponse.status).toBe(200);
  expect(JSON.parse(await fs.readFile(jsonFile, 'utf8'))).toEqual({
    Account: { loginPage: { welcome: 'New page title' } }
  });
  expect(db[key].translations['en-us']).toBe('Welcome back');

  const dynamicResponse = await save('dynamic', { 'zh-hk': '新的繁體' });
  expect(dynamicResponse.status).toBe(200);
  expect(db[key].translations).toEqual({
    'en-us': 'Welcome back',
    'zh-cn': '简体',
    'zh-hk': '新的繁體',
    hk: '新的繁體'
  });
  expect(await fs.readFile(jsonFile, 'utf8')).toContain('New page title');
});

it('requires administrator credentials and rejects saving a missing key', async () => {
  vi.mocked(requireFeedbackAdmin).mockResolvedValueOnce({ response: NextResponse.json({}, { status: 401 }) });
  expect((await save('dynamic', { 'en-us': 'Update' })).status).toBe(401);
  expect(updateDB).not.toHaveBeenCalled();
  expect((await save('next-intl', { 'en-us': 'Update' }, 'Missing.key')).status).toBe(404);
});
