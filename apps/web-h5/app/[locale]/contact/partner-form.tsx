import { Button, Input, Textarea } from '@go-tech-frontend/ui';
import { Building2, CircleAlert, CircleCheck, Send, Users } from 'lucide-react';
import { useState } from 'react';
import { DynamicText } from '@/app/components/DynamicI18nText.client';
import { useBatchTranslation } from '@/app/hooks/useBatchTranslation';
import { useLeaveMessage } from './use-leave-message';

const systems = [
  { code: 'pms', name: 'PMS', title: '租務管理系統', icon: Building2 },
  { code: 'hr', name: 'HRM', title: '人力資源系統', icon: Users }
] as const;

function PartnerInput({
  autoComplete,
  label,
  maxLength,
  name,
  type = 'text'
}: {
  autoComplete: string;
  label: string;
  maxLength?: number;
  name: string;
  type?: 'email' | 'tel' | 'text';
}) {
  const placeholder = useBatchTranslation(`請輸入您的${label}`);
  return (
    <div>
      <label htmlFor={`partner-${name}`} className="mb-2 block text-lg font-medium">
        <DynamicText text={label} />{' '}
        <span className="text-primary" aria-hidden="true">
          *
        </span>
      </label>
      <Input
        id={`partner-${name}`}
        name={name}
        type={type}
        autoComplete={autoComplete}
        maxLength={maxLength}
        placeholder={placeholder}
        required
        className="h-12"
      />
    </div>
  );
}

function PartnerSystems({ onChange, selected }: { onChange: (codes: string[]) => void; selected: string[] }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-lg font-medium">
        <DynamicText text="合作系統" />{' '}
        <span className="text-primary" aria-hidden="true">
          *
        </span>
        <span className="ml-2 text-sm font-normal text-muted-foreground">
          <DynamicText text="可多選" />
        </span>
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {systems.map(({ code, icon: Icon, name, title }) => {
          const checked = selected.includes(code);
          return (
            <label
              key={code}
              className={`relative flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${checked ? 'border-primary bg-primary/5' : 'border-input hover:border-primary/50'}`}
            >
              <input
                type="checkbox"
                name="bizType"
                value={code}
                className="sr-only"
                checked={checked}
                required={selected.length === 0}
                onChange={() => onChange(checked ? selected.filter(item => item !== code) : [...selected, code])}
              />
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${checked ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold">{name}</span>
                <span className="block text-xs text-muted-foreground">
                  <DynamicText text={title} />
                </span>
              </span>
              {checked && <CircleCheck className="absolute right-2 top-2 size-4 text-primary" aria-hidden="true" />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function PartnerForm() {
  const messagePlaceholder = useBatchTranslation('請輸入您想對我們說的');
  const [selected, setSelected] = useState<string[]>([]);
  const { errorMessage, formProps, pending, sent } = useLeaveMessage('partner');

  return (
    <section className="mx-auto max-w-2xl rounded-xl border-t-4 border-primary bg-card p-6 shadow-lg md:p-12">
      <h2 className="mb-2 text-center text-3xl font-bold text-primary md:text-4xl">
        <DynamicText text="申請成為合作夥伴" />
      </h2>
      <p className="mb-10 text-center text-muted-foreground">
        <DynamicText text="填寫以下資料，我們的夥伴團隊將盡快與您聯繫" />
      </p>
      <form {...formProps} onReset={() => setSelected([])}>
        <fieldset disabled={pending} className="min-w-0 space-y-6">
          <PartnerInput name="name" label="姓名" autoComplete="name" maxLength={30} />
          <PartnerInput name="company" label="公司名稱" autoComplete="organization" />
          <PartnerSystems selected={selected} onChange={setSelected} />
          <PartnerInput name="email" type="email" label="電子郵箱" autoComplete="email" maxLength={50} />
          <PartnerInput name="phone" type="tel" label="聯繫電話" autoComplete="tel" maxLength={64} />
          <div>
            <label htmlFor="partner-message" className="mb-2 block text-lg font-medium">
              <DynamicText text="您想說的" />{' '}
              <span className="text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <Textarea
              id="partner-message"
              name="message"
              placeholder={messagePlaceholder}
              required
              className="min-h-30 resize-y"
            />
          </div>
          <div className="flex flex-col items-center gap-3 pt-4">
            {sent && (
              <span role="status" className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CircleCheck className="size-5 shrink-0" aria-hidden="true" />
                <DynamicText text="合作申請已提交" />
              </span>
            )}
            {errorMessage && (
              <span role="alert" className="flex items-center gap-2 text-sm text-destructive">
                <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
                {errorMessage}
              </span>
            )}
            <Button type="submit" loading={pending} className="h-12 w-full max-w-xs text-lg">
              {!pending && <Send className="size-4" aria-hidden="true" />}
              <DynamicText key={pending ? 'pending' : 'submit'} text={pending ? '提交中…' : '提交申請'} />
            </Button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
