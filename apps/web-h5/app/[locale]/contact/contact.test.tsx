import { Sonner, toast } from '@go-tech/web-ui';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import StatsSection from '@/app/components/StatsSection';
import { clientFetch } from '@/lib/client-http/client-fetch';
import { ClientHttpError } from '@/lib/client-http/client-http-error';
import ContactPage from './page';

const route = vi.hoisted(() => ({ search: '' }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/contact',
  useSelectedLayoutSegment: () => null,
  useSearchParams: () => new URLSearchParams(route.search)
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/contexts/IframeContext', () => ({ useIframeContext: () => ({ hasIframe: false }) }));
vi.mock('@/contexts/ProductSelectionContext', () => ({
  useProductSelection: () => ({ product: new URLSearchParams(route.search).get('product') }),
  useOptionalProductSelection: () => ({ product: new URLSearchParams(route.search).get('product') })
}));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ scroll: _scroll, ...props }: ComponentProps<'a'> & { scroll?: boolean }) => <a {...props} />
}));
vi.mock('@/app/hooks/use-progress-router', () => ({
  useProgressRouter: () => ({
    replace: (href: string) => {
      route.search = new URL(href, location.href).search;
    }
  })
}));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('./contact.module.css', () => ({ default: { content: 'content' } }));
vi.mock('@/app/components/v2/Header', () => ({ default: () => null }));
vi.mock('@/app/components/Footer', () => ({ default: () => null }));
vi.mock('@/app/components/DynamicI18nText.client', () => ({ DynamicText: ({ text }: { text: string }) => text }));
vi.mock('@/app/hooks/useBatchTranslation', () => ({ useBatchTranslation: (text: string) => text }));
vi.mock('@/lib/client-http/client-fetch', () => ({ clientFetch: vi.fn() }));

const request = vi.mocked(clientFetch);
beforeEach(() => {
  route.search = '';
  vi.clearAllMocks();
  request.mockReset();
  vi.spyOn(toast, 'error');
});

function fillMessage() {
  render(<ContactPage />);
  const name = screen.getByRole<HTMLInputElement>('textbox', { name: '姓名' });
  const email = screen.getByRole<HTMLInputElement>('textbox', { name: '電郵' });
  const message = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '內容' });
  fireEvent.change(name, { target: { value: '  陳先生  ' } });
  fireEvent.change(email, { target: { value: '  chan@example.invalid  ' } });
  fireEvent.change(message, { target: { value: '  請提供系統介紹。  ' } });
  const submit = screen.getByRole<HTMLButtonElement>('button', { name: '提交留言' });
  return { name, email, message, submit };
}

it.each(['pms', 'hr'])('links from the %s homepage directly to the message board', product => {
  route.search = `?product=${product}`;
  const view = render(<StatsSection />);
  const link = screen.getByRole<HTMLAnchorElement>('link', { name: 'relaxedContact' });
  expect(link.getAttribute('href')).toBe(`/contact?product=${product}#message-board`);
  const hash = link.hash;
  view.rerender(<ContactPage />);
  expect(screen.getByRole('region', { name: '留言板' }).id).toBe(hash.slice(1));
});

it('links to WhatsApp from the contact card', () => {
  render(<ContactPage />);
  expect(screen.getByRole('link', { name: /WhatsApp/i }).getAttribute('href')).toBe('https://wa.me/85294114892');
});

it.each([200, '200'])('clears the message only after success with code %j', async code => {
  render(<Sonner position="top-right" richColors />);
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValue(pending.promise);
  const { email, message, name, submit } = fillMessage();
  expect(screen.getAllByRole('textbox')).toHaveLength(3);
  if (!submit.form) throw new Error('Missing message form');
  fireEvent.click(submit);
  expect(submit.disabled).toBe(true);
  expect(submit.textContent).toContain('提交中');
  fireEvent.submit(submit.form);
  expect(request).toHaveBeenCalledOnce();
  const [url, options] = request.mock.calls[0];
  expect(url).toBe('/go-tech/platform/leaveMessage/add');
  expect(options?.method).toBe('POST');
  expect(new Headers(options?.headers).get('content-type')).toContain('application/json');
  expect(JSON.parse(String(options?.body))).toEqual({
    name: '陳先生',
    email: 'chan@example.invalid',
    phone: '',
    message: '請提供系統介紹。'
  });
  expect(message.value.trim()).toBe('請提供系統介紹。');
  await act(async () => pending.resolve(Response.json({ code })));
  expect(await screen.findByText('我們已收到您的留言，謝謝！')).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('留言已提交');
  expect(toast.error).not.toHaveBeenCalled();
  expect([name.value, email.value, message.value]).toEqual(['', '', '']);
  fireEvent.change(name, { target: { value: '新留言' } });
  expect(screen.queryByText('留言已提交')).toBeNull();
});

it('gives visible feedback for missing fields, invalid email and whitespace-only content', () => {
  const { email, message, submit } = fillMessage();
  fireEvent.change(email, { target: { value: '' } });
  fireEvent.click(submit);
  expect(screen.getByRole('alert').textContent).toContain('請填寫');
  fireEvent.change(email, { target: { value: 'invalid' } });
  fireEvent.click(submit);
  expect(email.validity.typeMismatch).toBe(true);
  expect(screen.getByRole('alert').textContent).toContain('有效的電郵');
  fireEvent.change(email, { target: { value: 'chan@example.invalid' } });
  fireEvent.change(message, { target: { value: '   ' } });
  fireEvent.click(submit);
  expect(screen.getByRole('alert').textContent).toContain('請填寫');
  expect(request).not.toHaveBeenCalled();
});

it('does not treat a nested code as confirmation', async () => {
  request.mockResolvedValueOnce(Response.json({ data: { code: 200 } }));
  const { message, submit } = fillMessage();
  fireEvent.click(submit);
  await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
  expect(screen.queryByText('留言已提交')).toBeNull();
  expect(message.value.trim()).toBe('請提供系統介紹。');
});

it('preserves the message for retry after a request failure', async () => {
  const error = new ClientHttpError({ kind: 'network' });
  error.markNotified();
  request.mockRejectedValueOnce(error);
  const { email, message, name, submit } = fillMessage();
  const draft = [name.value, email.value, message.value];
  fireEvent.click(submit);
  expect(request).toHaveBeenCalledOnce();
  await waitFor(() => expect(submit.disabled).toBe(false));
  expect(screen.getByRole('alert').textContent).toContain('留言提交失敗');
  expect([name.value, email.value, message.value]).toEqual(draft);
  expect(toast.error).not.toHaveBeenCalled();
});

it('allows both partner systems to be selected without sending an application', () => {
  const view = render(<ContactPage />);
  fireEvent.click(screen.getByRole('button', { name: /合作夥伴/ }));
  view.rerender(<ContactPage />);
  expect(screen.getByRole('textbox', { name: /公司名稱/ })).toBeTruthy();
  const pms = screen.getByRole<HTMLInputElement>('checkbox', { name: /PMS/ });
  const hrm = screen.getByRole<HTMLInputElement>('checkbox', { name: /HRM/ });
  fireEvent.click(pms);
  fireEvent.click(hrm);
  expect([pms.checked, hrm.checked]).toEqual([true, true]);
  const submit = screen.getByRole<HTMLButtonElement>('button', { name: '提交申請' });
  expect(submit.disabled).toBe(true);
  if (!submit.form) throw new Error('Missing partner form');
  expect(fireEvent.submit(submit.form)).toBe(false);
  expect(request).not.toHaveBeenCalled();
});
