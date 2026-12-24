'use client';

import { useCountDown } from '@go-tech/hooks';
import { Button, Input, toast } from '@go-tech/web-ui';
import { useKeyPress } from 'ahooks';
import { CircleAlert, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import z from 'zod';
import { DynamicText } from '@/app/components/DynamicI18nText.client';
import Link from '@/app/components/Link';
import { useProgressRouter } from '@/app/hooks/use-progress-router';
import { useBatchTranslation } from '@/app/hooks/useBatchTranslation';
import { reportClientHttpError } from '@/app/lib/report-client-http-error';
import authBgImg from '@/assets/background.webp';
import { clientFetch } from '@/lib/client-http/client-fetch';
import { isNotifiedClientHttpError } from '@/lib/client-http/client-http-error';
import { formatValidationError } from '@/lib/format-validation-error';

const inputClassNames = {
  root: 'min-w-0 flex-1 h-14 px-3 pr-12 border-border',
  control: 'w-full min-w-0 md:text-sm text-base text-foreground caret-foreground'
};

const ForgetPassword = () => {
  const router = useProgressRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const verificationCodeInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const confirmPasswordInput = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    account: '',
    verificationCode: '',
    pwd: '',
    verifyPwd: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step === 1) passwordInput.current?.focus();
  }, [step]);

  const codeSentMsg = useBatchTranslation('驗證碼已發送至您的郵箱');
  const codeFailMsg = useBatchTranslation('驗證碼發送失敗，請稍後再試');
  const operationFailed = useBatchTranslation('操作失敗');
  const resetSuccessLoading = useBatchTranslation('重置密碼成功, 正在為您跳转登录页面...');
  const resetSuccessMsg = useBatchTranslation('跳轉成功, 請登入');
  const sendCodeText = useBatchTranslation('發送驗證碼');
  const sendingText = useBatchTranslation('發送中...');
  const retrySuffix = useBatchTranslation('後重發');
  const passwordPlaceholder = useBatchTranslation('請輸入密碼');
  const pwdConfirmPlaceholder = useBatchTranslation('請再次輸入密碼');
  const accountPlaceholder = useBatchTranslation('請輸入登入帳號');
  const codePlaceholder = useBatchTranslation('請輸入收到的驗證碼');
  const processingText = useBatchTranslation('處理中...');
  const confirmResetText = useBatchTranslation('確認重置');
  const nextStepText = useBatchTranslation('下一步');
  const codeLabel = useBatchTranslation('驗證碼');

  // schema 校验消息
  const emailRequiredMsg = useBatchTranslation('請輸入邮箱');
  const emailInvalidMsg = useBatchTranslation('請輸入正確的郵箱');
  const verificationCodeRequired = useBatchTranslation('請輸入驗證碼');
  const passwordMinLengthMsg = useBatchTranslation('密码至少需要6位字符');
  const passwordPatternMsg = useBatchTranslation('密码需至少包含一个字母、一个数字和一个特殊字符');
  const passwordMismatchMsg = useBatchTranslation('密码不一致');

  const sendCodeSchema = z.object({
    account: z.string().min(1, emailRequiredMsg).email({ message: emailInvalidMsg }).trim()
  });

  const verificationCodeSchema = sendCodeSchema.extend({
    verificationCode: z.string().min(1, verificationCodeRequired)
  });

  const forgetPwdVerifySchema = verificationCodeSchema
    .extend({
      pwd: z
        .string()
        .min(6, passwordMinLengthMsg)
        .regex(/^(?=.*[a-zA-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9]).+$/, passwordPatternMsg)
        .trim(),
      verifyPwd: z.string().trim()
    })
    .refine(data => data.pwd === data.verifyPwd, {
      message: passwordMismatchMsg,
      path: ['confirmPassword']
    });

  const [targetDate, setTargetDate] = useState<number>();

  const [countdown] = useCountDown({
    targetDate,
    onEnd() {
      setTargetDate(undefined);
    }
  });

  const isCodeButtonDisabled = isSendingCode || targetDate !== undefined || !formData.account;

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSendCode = async () => {
    if (isCodeButtonDisabled) return;

    const result = sendCodeSchema.safeParse(formData);

    if (!result.success) {
      const message = formatValidationError(result.error);
      toast.error(message);
      return;
    }

    try {
      setIsSendingCode(true);

      const response = await clientFetch(`/go-tech/platform/platformCustomer/sendCode?email=${formData.account}`, {
        method: 'POST'
      });
      const fetchResult = await response.json();

      if (fetchResult?.code === 200) {
        toast.success(codeSentMsg);
        setTargetDate(Date.now() + 60 * 1000);
        verificationCodeInput.current?.focus();
        return;
      }
      throw new Error(codeFailMsg);
    } catch (err) {
      reportClientHttpError(err, '/go-tech/platform/platformCustomer/sendCode');
      if (!isNotifiedClientHttpError(err)) toast.error(err instanceof Error ? err.message : codeFailMsg);
    } finally {
      setIsSendingCode(false);
    }
  };

  const handlePrevSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const result = verificationCodeSchema.safeParse(formData);

    if (!result.success) {
      toast.error(formatValidationError(result.error));
      return;
    }

    try {
      setIsLoading(true);
      const response = await clientFetch('/go-tech/platform/platformCustomer/forgetPwdVerify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: formData.account,
          verificationCode: formData.verificationCode
        })
      });

      const validatedResult = await response.json();

      if (validatedResult.code !== 200) throw new Error(operationFailed);
      setStep(1);
      setTargetDate(undefined);
    } catch (error) {
      reportClientHttpError(error, '/go-tech/platform/platformCustomer/forgetPwdVerify');
      if (!isNotifiedClientHttpError(error)) toast.error(error instanceof Error ? error.message : operationFailed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0 || isLoading) return;

    const result = forgetPwdVerifySchema.safeParse(formData);

    if (!result.success) {
      toast.error(formatValidationError(result.error));
      return;
    }
    try {
      setIsLoading(true);

      const response = await clientFetch('/go-tech/platform/platformCustomer/resetPwd', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: result.data.account,
          password: result.data.pwd
        })
      });

      const resetResult = await response.json();
      if (resetResult.code !== 200) throw new Error(operationFailed);

      toast.promise(
        new Promise<boolean>(resolve => {
          setTimeout(() => {
            resolve(true);
          }, 1000);
        }),
        {
          loading: resetSuccessLoading,
          success: resetSuccessMsg,
          duration: 1000,
          onAutoClose() {
            toast.dismiss();
            router.push('/account/login');
          }
        }
      );
    } catch (err) {
      reportClientHttpError(err, '/go-tech/platform/platformCustomer/resetPwd');
      if (!isNotifiedClientHttpError(err)) toast.error(err instanceof Error ? err.message : operationFailed);
    } finally {
      setIsLoading(false);
    }
  };

  useKeyPress(
    event => event.key === 'Enter',
    event => {
      const input = event.target;
      // Safari can report Enter before the IME has finished handling it.
      if (!(input instanceof HTMLInputElement) || event.isComposing || event.keyCode === 229) return;

      event.preventDefault();
      if (event.repeat) return;

      if (input.name === 'account') return handleSendCode();
      if (input === passwordInput.current) confirmPasswordInput.current?.focus();
      else input.form?.requestSubmit();
    },
    { target: formRef }
  );

  let sendCodeLabel = sendCodeText;
  if (isSendingCode) sendCodeLabel = sendingText;
  else if (countdown > 0) sendCodeLabel = `${Math.ceil(countdown / 1000)}s ${retrySuffix}`;

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4">
      {/* Background */}
      <Image src={authBgImg} alt="Background" loading="eager" fill className="absolute inset-0 h-full object-cover" />
      <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" />

      {/* Register Card */}
      <div className="relative bg-background rounded-2xl shadow-2xl w-full max-w-xl min-w-0 p-6 md:p-12 my-8">
        {/* Close Button */}
        <Link href="/" className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-6 h-6" />
        </Link>

        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <Image
            src="/images/cog-tech-logo.png"
            alt="logo"
            className="w-40 h-auto"
            loading="eager"
            width={160}
            height={160}
          />
        </div>

        <h1 className="text-2xl font-bold text-center text-foreground mb-6">
          <DynamicText text="重置您的密碼" />
        </h1>

        {/* Keep the email instructions separate from the account input to avoid triggering Safari AutoFill. */}
        {step === 0 && (
          <p className="mb-4 text-sm text-muted-foreground">
            <DynamicText text="請輸入註冊時使用的電子郵箱以接收驗證碼。" />
          </p>
        )}
        <form ref={formRef} onSubmit={step === 1 ? handleSubmit : handlePrevSubmit} className="space-y-4">
          {step === 1 ? (
            <>
              <div className="flex items-center gap-2">
                <span className="text-destructive">*</span>
                <Input
                  ref={passwordInput}
                  type="text"
                  enterKeyHint="next"
                  placeholder={passwordPlaceholder}
                  value={formData.pwd}
                  onChange={handleChange('pwd')}
                  classNames={inputClassNames}
                />
              </div>
              <p className="text-xs text-gray-400 mt-2 ml-5 flex items-center gap-1">
                <CircleAlert className="w-3.5 h-3.5" />
                <DynamicText text="密碼至少需要6位字符，並至少包含一個字母、一個數字和一個特殊字符" />
              </p>
              <div className="flex items-center gap-2">
                <span className="text-destructive">*</span>
                <Input
                  ref={confirmPasswordInput}
                  type="text"
                  enterKeyHint="done"
                  placeholder={pwdConfirmPlaceholder}
                  value={formData.verifyPwd}
                  onChange={handleChange('verifyPwd')}
                  classNames={inputClassNames}
                />
              </div>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-14 text-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {isLoading ? processingText : confirmResetText}
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="text-destructive">*</span>
                <Input
                  type="text"
                  name="account"
                  autoComplete="off"
                  aria-label={accountPlaceholder}
                  enterKeyHint="send"
                  placeholder={accountPlaceholder}
                  value={formData.account}
                  onChange={handleChange('account')}
                  classNames={{
                    root: 'min-w-0 flex-1 h-14 px-3 pr-12 border-border',
                    control: 'w-full min-w-0 md:text-sm text-base text-foreground caret-foreground'
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="w-full sm:w-auto text-sm text-muted-foreground whitespace-nowrap">{codeLabel}</span>
                <Input
                  ref={verificationCodeInput}
                  type="text"
                  enterKeyHint="next"
                  placeholder={codePlaceholder}
                  value={formData.verificationCode}
                  onChange={handleChange('verificationCode')}
                  classNames={{
                    root: 'min-w-0 flex-1 h-14 px-3 pr-12 border-border',
                    control: 'w-full min-w-0 md:text-sm text-base text-foreground caret-foreground'
                  }}
                />
                <Button
                  type="button"
                  onClick={handleSendCode}
                  disabled={isCodeButtonDisabled}
                  className="h-12 px-3 md:px-6 bg-primary text-primary-foreground hover:bg-primary/90 whitespace-nowrap"
                >
                  {sendCodeLabel}
                </Button>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-14 text-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {isLoading ? processingText : nextStepText}
              </Button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default ForgetPassword;
