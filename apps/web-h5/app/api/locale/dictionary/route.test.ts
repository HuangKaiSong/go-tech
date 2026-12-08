import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { requireFeedbackAdmin } from '@/app/api/feedback/features/admin/auth';
import { loadLocale } from '@/locales';
import { GET, POST } from './route';

vi.mock('@/db', () => ({ withRuntimeScope: (handler: unknown) => handler }));
vi.mock('@/app/api/feedback/features/admin/auth', () => ({ requireFeedbackAdmin: vi.fn() }));
vi.mock('@/lib/browser-monitor/server', () => ({ captureServerRouteError: vi.fn() }));

let directory: string;
let dictionary: string;

beforeEach(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'h5-locale-dictionary-'));
  dictionary = path.join(directory, 'locales', 'en-us', 'index.json');
  vi.stubEnv('H5_TRANSLATIONS_DIR', directory);
  vi.mocked(requireFeedbackAdmin).mockResolvedValue({ admin: { id: 1 } });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await fs.rm(directory, { recursive: true, force: true });
});

function request(body: unknown) {
  return new NextRequest('http://localhost/api/locale/dictionary', { method: 'POST', body: JSON.stringify(body) });
}

it('merges sparse updates for the page and API while keeping only the submitted overrides on disk', async () => {
  const base = loadLocale('en-us');
  const title = { Account: { loginTitle: 'Live login title' } };
  const welcome = { Account: { loginPage: { welcome: 'Live welcome' } } };

  const responses = await Promise.all([POST(request({ 'en-us': title })), POST(request({ 'en-us': welcome }))]);
  expect(responses.map(response => response.status)).toEqual([204, 204]);
  expect(JSON.parse(await fs.readFile(dictionary, 'utf8'))).toEqual({
    Account: { ...title.Account, ...welcome.Account }
  });

  const response = await GET();
  const messages = await response.json();
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(messages['en-us']).toEqual(loadLocale('en-us'));
  expect(messages['en-us']).toMatchObject(title);
  expect(messages['en-us']).toMatchObject(welcome);
  expect(messages['en-us'].Account).toHaveProperty('passwordPlaceholder');

  await fs.rm(dictionary);
  expect(loadLocale('en-us')).toEqual(base);
});

it('rejects unauthenticated or invalid writes before creating an override file', async () => {
  vi.mocked(requireFeedbackAdmin).mockResolvedValueOnce({ response: NextResponse.json({}, { status: 401 }) });
  expect((await POST(request({ 'en-us': { Account: { loginTitle: 'Unauthenticated update' } } }))).status).toBe(401);
  expect((await POST(request({ 'en-us': [] }))).status).toBe(400);
  await expect(fs.stat(dictionary)).rejects.toHaveProperty('code', 'ENOENT');
});
