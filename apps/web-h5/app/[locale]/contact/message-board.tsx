import { Button, Input, Textarea } from '@go-tech-frontend/ui';
import { CircleAlert, CircleCheck, Send } from 'lucide-react';
import { DynamicText } from '@/app/components/DynamicI18nText.client';
import { MESSAGE_BOARD_ID } from '@/app/lib/product-navigation';
import { useLeaveMessage } from './use-leave-message';

export default function MessageBoard() {
  const { errorMessage, formProps, pending, sent } = useLeaveMessage('message');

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
      <form {...formProps}>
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
            {sent && (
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
