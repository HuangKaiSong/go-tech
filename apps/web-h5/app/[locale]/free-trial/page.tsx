'use client';

import { Button, Input } from '@go-tech-frontend/ui';
import { CheckCircle } from 'lucide-react';
import { useState } from 'react';
import Footer from '@/app/components/Footer';
import Header from '@/app/components/v2/Header';
import { useProgressRouter } from '@/app/hooks/use-progress-router';
import { DynamicText } from '../../components/DynamicI18nText.client';
import { useBatchTranslation } from '../../hooks/useBatchTranslation';

const FreeTrial = () => {
  const router = useProgressRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: ''
  });
  const namePlaceholder = useBatchTranslation('請輸入您的姓名');
  const emailPlaceholder = useBatchTranslation('請輸入您的電子郵箱');
  const phonePlaceholder = useBatchTranslation('請輸入您的聯繫電話');
  const companyPlaceholder = useBatchTranslation('請輸入您的公司名稱（選填）');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle trial registration
    router.push('/');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const trialBenefits = ['14天完整功能體驗', '無需信用卡', '專人客服支援', '數據安全保障'];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 pt-32 pb-16 bg-linear-to-b from-primary/10 to-background">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h1 className="text-3xl md:text-4xl font-bold text-primary mb-4">
                <DynamicText text="立即開始14天免費試用" />
              </h1>
              <p className="text-muted-foreground text-lg">
                <DynamicText text="體驗完整功能，無需任何付款" />
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Benefits */}
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-8">
                <h2 className="text-xl font-bold text-foreground mb-6">
                  <DynamicText text="試用包含" />
                </h2>
                <ul className="space-y-4">
                  {trialBenefits.map((benefit, index) => (
                    <li key={index} className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                      <span className="text-foreground">
                        <DynamicText text={benefit} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Form */}
              <div className="bg-card text-card-foreground border border-border rounded-lg shadow-lg p-8">
                <h2 className="text-xl font-bold mb-6">
                  <DynamicText text="填寫資料" />
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="trial-name" className="block text-sm font-medium mb-1">
                      <DynamicText text="姓名" /> <span className="text-primary">*</span>
                    </label>
                    <Input
                      id="trial-name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder={namePlaceholder}
                      required
                      className="h-11 border-muted-foreground/80"
                    />
                  </div>

                  <div>
                    <label htmlFor="trial-email" className="block text-sm font-medium mb-1">
                      <DynamicText text="電子郵箱" /> <span className="text-primary">*</span>
                    </label>
                    <Input
                      id="trial-email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder={emailPlaceholder}
                      required
                      className="h-11 border-muted-foreground/80"
                    />
                  </div>

                  <div>
                    <label htmlFor="trial-phone" className="block text-sm font-medium mb-1">
                      <DynamicText text="聯繫電話" /> <span className="text-primary">*</span>
                    </label>
                    <Input
                      id="trial-phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder={phonePlaceholder}
                      required
                      className="h-11 border-muted-foreground/80"
                    />
                  </div>

                  <div>
                    <label htmlFor="trial-company" className="block text-sm font-medium mb-1">
                      <DynamicText text="公司名稱" />
                    </label>
                    <Input
                      id="trial-company"
                      name="company"
                      value={formData.company}
                      onChange={handleChange}
                      placeholder={companyPlaceholder}
                      className="h-11 border-muted-foreground/80"
                    />
                  </div>

                  <div className="pt-4">
                    <Button
                      type="submit"
                      className="w-full h-12 text-lg bg-primary text-black hover:bg-primary active:bg-primary"
                    >
                      <DynamicText text="開始免費試用" />
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default FreeTrial;
