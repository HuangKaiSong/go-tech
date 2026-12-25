import { toast } from '@go-tech/web-ui';
import type { FormEvent } from 'react';
import { useRef, useState } from 'react';
import { useBatchTranslation } from '@/app/hooks/useBatchTranslation';
import { clientFetch } from '@/lib/client-http/client-fetch';
import { isNotifiedClientHttpError } from '@/lib/client-http/client-http-error';

type SubmissionStatus = 'failed' | 'idle' | 'invalidEmail' | 'missing' | 'missingSystem' | 'pending' | 'sent';

export function useLeaveMessage(kind: 'message' | 'partner') {
  const isPartner = kind === 'partner';
  const submitting = useRef(false);
  const [status, setStatus] = useState<SubmissionStatus>('idle');
  const pending = status === 'pending';
  const submitSuccess = useBatchTranslation(
    isPartner ? '我們已收到您的合作申請，謝謝！' : '我們已收到您的留言，謝謝！'
  );
  const submitFailed = useBatchTranslation(isPartner ? '申請提交失敗，請稍後重試。' : '留言提交失敗，請稍後重試。');
  const errors: Partial<Record<SubmissionStatus, string>> = {
    failed: submitFailed,
    invalidEmail: useBatchTranslation('請輸入有效的電郵地址。'),
    missing: useBatchTranslation(isPartner ? '請填寫所有必填欄位。' : '請填寫姓名、電郵及留言內容。'),
    missingSystem: useBatchTranslation('請至少選擇一個合作系統。')
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const name = read('name');
    const email = read('email');
    const message = read('message');
    const phone = read('phone');
    const company = read('company');
    if (!name || !email || !message || (isPartner && (!company || !phone))) {
      setStatus('missing');
      return;
    }

    // FormData 按表單順序收集已勾選的系統，與點選順序無關。
    const bizType = data.getAll('bizType').join(',');
    if (isPartner && !bizType) {
      setStatus('missingSystem');
      return;
    }

    // 普通留言沿用原請求格式，由平台默認為 type 1。
    const payload = isPartner
      ? { name, email, phone, message, type: 2, company, bizType }
      : { name, email, phone: '', message };
    submitting.current = true;
    setStatus('pending');
    try {
      const response = await clientFetch('/go-tech/platform/leaveMessage/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result: unknown = await response.json();
      if (
        !result ||
        typeof result !== 'object' ||
        !('code' in result) ||
        (result.code !== 200 && result.code !== '200')
      ) {
        throw new Error('Invalid leaveMessage response');
      }
      form.reset();
      setStatus('sent');
      toast.success(submitSuccess);
    } catch (error) {
      setStatus('failed');
      if (!isNotifiedClientHttpError(error)) toast.error(submitFailed);
    } finally {
      submitting.current = false;
    }
  }

  function handleInvalid(event: FormEvent<HTMLFormElement>) {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      if (input.name === 'bizType') return setStatus('missingSystem');
      if (input.validity.typeMismatch) return setStatus('invalidEmail');
    }
    setStatus('missing');
  }

  return {
    errorMessage: errors[status],
    pending,
    sent: status === 'sent',
    formProps: {
      'aria-busy': pending,
      method: 'post',
      onChange: () => setStatus('idle'),
      onInvalid: handleInvalid,
      onSubmit: handleSubmit
    }
  };
}
