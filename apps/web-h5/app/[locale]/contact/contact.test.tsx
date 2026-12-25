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

function expectPostedMessage(body: Record<string, string | number>) {
  expect(request).toHaveBeenCalledOnce();
  const [url, options] = request.mock.calls[0];
  expect(url).toBe('/go-tech/platform/leaveMessage/add');
  expect(options?.method).toBe('POST');
  expect(new Headers(options?.headers).get('content-type')).toContain('application/json');
  expect(JSON.parse(String(options?.body))).toEqual(body);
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
  expectPostedMessage({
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

const partner = {
  name: '陳小姐',
  company: '示例公司',
  email: 'partner@example.invalid',
  phone: '61234567',
  message: '希望了解合作詳情。'
};

function fillApplication() {
  const view = render(<ContactPage />);
  fireEvent.click(screen.getByRole('button', { name: /合作夥伴/ }));
  view.rerender(<ContactPage />);
  const fields = [
    ['姓名', partner.name],
    ['公司名稱', partner.company],
    ['電子郵箱', partner.email],
    ['聯繫電話', partner.phone],
    ['您想說的', partner.message]
  ].map(([label, value]) => {
    const field = screen.getByRole<HTMLInputElement | HTMLTextAreaElement>('textbox', { name: label });
    fireEvent.change(field, { target: { value: `  ${value}  ` } });
    return field;
  });
  const pms = screen.getByRole<HTMLInputElement>('checkbox', { name: /PMS/ });
  const hr = screen.getByRole<HTMLInputElement>('checkbox', { name: /HRM/ });
  const submit = screen.getByRole<HTMLButtonElement>('button', { name: '提交申請' });
  return { fields, pms, hr, submit };
}

it('requires at least one partner system', () => {
  const { submit } = fillApplication();
  expect(submit.disabled).toBe(false);
  fireEvent.click(submit);
  expect(screen.getByRole('alert').textContent).toBe('請至少選擇一個合作系統。');
  expect(request).not.toHaveBeenCalled();
});

it('submits both partner systems in canonical order and resets the form on success', async () => {
  render(<Sonner position="top-right" richColors />);
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValue(pending.promise);
  const { fields, hr, pms, submit } = fillApplication();
  fireEvent.click(hr);
  fireEvent.click(pms);
  expect([pms.checked, hr.checked]).toEqual([true, true]);
  if (!submit.form) throw new Error('Missing partner form');
  fireEvent.click(submit);
  expect(submit.disabled).toBe(true);
  fireEvent.submit(submit.form);
  expectPostedMessage({ ...partner, type: 2, bizType: 'pms,hr' });
  await act(async () => pending.resolve(Response.json({ code: 200 })));
  expect(await screen.findByText('我們已收到您的合作申請，謝謝！')).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('合作申請已提交');
  for (const field of fields) expect(field.value).toBe('');
  expect([pms.checked, hr.checked]).toEqual([false, false]);
  expect(submit.disabled).toBe(false);
});

it.each(['hr', 'pms'] as const)('keeps the %s application and its selection for retry after failure', async bizType => {
  const error = new ClientHttpError({ kind: 'network' });
  error.markNotified();
  request.mockRejectedValueOnce(error);
  const { fields, hr, pms, submit } = fillApplication();
  const draft = fields.map(field => field.value);
  fireEvent.click(bizType === 'hr' ? hr : pms);
  fireEvent.click(submit);
  expectPostedMessage({ ...partner, type: 2, bizType });
  await waitFor(() => expect(submit.disabled).toBe(false));
  expect(screen.getByRole('alert').textContent).toContain('申請提交失敗');
  expect(fields.map(field => field.value)).toEqual(draft);
  expect([pms.checked, hr.checked]).toEqual([bizType === 'pms', bizType === 'hr']);
  expect(toast.error).not.toHaveBeenCalled();
});
