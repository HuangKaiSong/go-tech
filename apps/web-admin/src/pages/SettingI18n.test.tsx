import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import TranslationDictionaryPage from './SettingI18n';

vi.mock('@/hooks/use-auth', () => ({ getStoredToken: () => 'Bearer local-admin' }));
vi.mock('@go-tech-frontend/ui', () => ({ toast: { success: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('lets the administrator choose between matching entries and only saves the edited language', async () => {
  const key = 'Account.loginPage.welcome';
  const translations = { 'en-us': 'Welcome back', 'zh-hk': '歡迎回來' };
  const dynamic = { dictionary: 'dynamic', key, source: '歡迎回來', translations };
  const page = { dictionary: 'next-intl', key, translations };
  const saved = { ...page, translations: { ...translations, 'en-us': 'Welcome to the portal' } };
  const fetch = vi.fn(async (_url: string, init: RequestInit) =>
    init.method === 'POST' ? Response.json({ entry: saved }) : Response.json({ results: [dynamic, page] })
  );
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect = vi.fn();
      observe = vi.fn();
      unobserve = vi.fn();
    }
  );
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <TranslationDictionaryPage />
    </QueryClientProvider>
  );

  fireEvent.change(screen.getByLabelText('搜尋詞條'), { target: { value: 'Welcome back' } });
  fireEvent.click(screen.getByRole('button', { name: /搜\s*尋/ }));
  const pageEntry = await screen.findByRole('button', { name: /頁面文案.*Account\.loginPage\.welcome/ });
  expect(screen.getByRole('button', { name: /動態翻譯.*Account\.loginPage\.welcome/ })).toBeInTheDocument();
  fireEvent.click(pageEntry);
  fireEvent.change(screen.getByRole('textbox', { name: '英文' }), { target: { value: 'Welcome to the portal' } });
  fireEvent.click(screen.getByRole('button', { name: '保存譯文' }));

  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  const [, init] = fetch.mock.calls[1];
  expect(JSON.parse(String(init.body))).toEqual({
    dictionary: 'next-intl',
    key,
    translations: { 'en-us': 'Welcome to the portal' }
  });
  expect(new Headers(init.headers).get('Authorization')).toBe('Bearer local-admin');
  expect(screen.getByRole('textbox', { name: '繁體中文' })).toHaveValue('歡迎回來');
});
