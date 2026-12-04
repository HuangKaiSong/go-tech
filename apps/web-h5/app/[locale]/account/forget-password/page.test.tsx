import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clientFetch } from '@/lib/client-http/client-fetch';
import ForgetPassword from './page';

vi.mock('@go-tech/web-ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@go-tech/web-ui')>()),
  toast: { error: vi.fn(), promise: vi.fn(), success: vi.fn() }
}));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/app/components/DynamicI18nText.client', () => ({ DynamicText: ({ text }: { text: string }) => text }));
vi.mock('@/app/components/Link', () => ({ default: () => null }));
vi.mock('@/app/hooks/use-progress-router', () => ({ useProgressRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/app/hooks/useBatchTranslation', () => ({ useBatchTranslation: (text: string) => text }));
vi.mock('@/lib/client-http/client-fetch', () => ({ clientFetch: vi.fn() }));

const enter = { key: 'Enter' };
const account = 'test@example.invalid';
const password = 'Example1!';
const endpoints = '/go-tech/platform/platformCustomer';
const mockFetch = vi.mocked(clientFetch);

describe('forget password keyboard flow', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    mockFetch.mockImplementation(async () => Response.json({ code: 200 }));
  });

  it('sends the code, verifies it and resets the password from the corresponding fields', async () => {
    render(<ForgetPassword />);
    const accountInput = screen.getByPlaceholderText('請輸入登入帳號');
    const codeInput = screen.getByPlaceholderText('請輸入收到的驗證碼');

    accountInput.focus();
    fireEvent.change(accountInput, { target: { value: account } });
    fireEvent.keyDown(accountInput, enter);

    expect(mockFetch).toHaveBeenCalledExactlyOnceWith(`${endpoints}/sendCode?email=${account}`, { method: 'POST' });
    await waitFor(() => expect(document.activeElement).toBe(codeInput));

    fireEvent.change(codeInput, { target: { value: '123456' } });
    fireEvent.keyDown(codeInput, enter);

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `${endpoints}/forgetPwdVerify`,
      expect.objectContaining({ body: JSON.stringify({ email: account, verificationCode: '123456' }) })
    );
    const passwordInput = await screen.findByPlaceholderText('請輸入密碼');
    expect(document.activeElement).toBe(passwordInput);

    fireEvent.change(passwordInput, { target: { value: password } });
    fireEvent.keyDown(passwordInput, enter);

    const confirmInput = screen.getByPlaceholderText('請再次輸入密碼');
    expect(document.activeElement).toBe(confirmInput);
    expect(mockFetch).toHaveBeenCalledTimes(2);

    fireEvent.change(confirmInput, { target: { value: password } });
    fireEvent.keyDown(confirmInput, { ...enter, repeat: true });
    expect(mockFetch).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(confirmInput, enter);
    fireEvent.keyDown(confirmInput, enter);

    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(mockFetch).toHaveBeenNthCalledWith(
      3,
      `${endpoints}/resetPwd`,
      expect.objectContaining({ body: JSON.stringify({ email: account, password }) })
    );
    await waitFor(() => expect(screen.getByRole('button', { name: '確認重置' })).toBeTruthy());
  });

  it('ignores Enter for an empty account, IME composition and the resend cooldown', async () => {
    render(<ForgetPassword />);
    const accountInput = screen.getByPlaceholderText('請輸入登入帳號');
    const codeInput = screen.getByPlaceholderText('請輸入收到的驗證碼');

    accountInput.focus();
    fireEvent.keyDown(accountInput, enter);
    fireEvent.change(accountInput, { target: { value: account } });
    fireEvent.keyDown(accountInput, { ...enter, isComposing: true });
    fireEvent.keyDown(accountInput, { ...enter, keyCode: 229 });
    expect(mockFetch).not.toHaveBeenCalled();

    fireEvent.keyDown(accountInput, enter);
    await waitFor(() => expect(document.activeElement).toBe(codeInput));
    accountInput.focus();
    fireEvent.keyDown(accountInput, enter);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
