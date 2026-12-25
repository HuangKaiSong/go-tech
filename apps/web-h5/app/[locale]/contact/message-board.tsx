import { Button, Input, Textarea } from '@go-tech-frontend/ui';
import { toast } from '@go-tech/web-ui';
import { CircleAlert, CircleCheck, Send } from 'lucide-react';
import type { FormEvent } from 'react';
import { useRef, useState } from 'react';
import { DynamicText } from '@/app/components/DynamicI18nText.client';
import { useBatchTranslation } from '@/app/hooks/useBatchTranslation';
import { MESSAGE_BOARD_ID } from '@/app/lib/product-navigation';
import { clientFetch } from '@/lib/client-http/client-fetch';
import { isNotifiedClientHttpError } from '@/lib/client-http/client-http-error';

type SubmissionStatus = 'failed' | 'idle' | 'invalidEmail' | 'missing' | 'pending' | 'sent';

export default function MessageBoard() {
  const submitting = useRef(false);
  const [status, setStatus] = useState<SubmissionStatus>('idle');
  const pending = status === 'pending';
  const missingFields = useBatchTranslation('請填寫姓名、電郵及留言內容。');
  const invalidEmail = useBatchTranslation('請輸入有效的電郵地址。');
  const submitFailed = useBatchTranslation('留言提交失敗，請稍後重試。');
  const submitSuccess = useBatchTranslation('我們已收到您的留言，謝謝！');
  const errors: Partial<Record<SubmissionStatus, string>> = {
    failed: submitFailed,
    missing: missingFields,
    invalidEmail
  };
  const errorMessage = errors[status];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();
    if (!name || !email || !message) {
      setStatus('missing');
      return;
    }

    submitting.current = true;
    setStatus('pending');
    try {
      const response = await clientFetch('/go-tech/platform/leaveMessage/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // 留言板不收集電話，原接口的 phone 欄位不可為 null。
        body: JSON.stringify({ name, email, phone: '', message })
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

  return (
    <section
      id={MESSAGE_BOARD_ID}
      aria-labelledby="message-board-title"
      className="scroll-mt-4 rounded-xl border border-border bg-card p-6 shadow-sm md:p-10"
    >
      <h2 id="message-board-title" className="mb-3 text-2xl font-bold text-foreground md:text-3xl">
        <DynamicText text="留言板" />
      </h2>
      <p className="mb-8 text-muted-foreground">
        <DynamicText text="歡迎留下您的問題或意見，留言只會交給我們，不會公開顯示。" />
      </p>
      <form
        method="post"
        onSubmit={handleSubmit}
        onChange={() => setStatus('idle')}
        onInvalid={event => {
          const input = event.target;
          setStatus(input instanceof HTMLInputElement && input.validity.typeMismatch ? 'invalidEmail' : 'missing');
        }}
        aria-busy={pending}
      >
        <fieldset disabled={pending} className="grid min-w-0 gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="message-name" className="mb-2 block text-sm font-medium">
              <DynamicText text="姓名" />{' '}
              <span className="text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <Input id="message-name" name="name" autoComplete="name" required maxLength={30} className="h-12" />
          </div>
          <div>
            <label htmlFor="message-email" className="mb-2 block text-sm font-medium">
              <DynamicText text="電郵" />{' '}
              <span className="text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <Input
              id="message-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={50}
              className="h-12"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="message-content" className="mb-2 block text-sm font-medium">
              <DynamicText text="內容" />{' '}
              <span className="text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <Textarea id="message-content" name="message" required rows={6} className="resize-y" />
          </div>
          <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:items-center md:col-span-2">
            <Button type="submit" loading={pending} className="h-12 px-8">
              {!pending && <Send className="h-4 w-4" aria-hidden="true" />}
              <DynamicText key={pending ? 'pending' : 'submit'} text={pending ? '提交中…' : '提交留言'} />
            </Button>
            {status === 'sent' && (
              <span role="status" className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CircleCheck className="size-5 shrink-0" aria-hidden="true" />
                <DynamicText text="留言已提交" />
              </span>
            )}
            {errorMessage && (
              <span role="alert" className="flex items-center gap-2 text-sm text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
                {errorMessage}
              </span>
            )}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
