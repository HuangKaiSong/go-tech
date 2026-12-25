'use client';

import { Award, Handshake, Headphones, Info, TrendingUp } from 'lucide-react';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Footer from '@/app/components/Footer';
import Header from '@/app/components/v2/Header';
import { useProgressRouter } from '@/app/hooks/use-progress-router';
import partnerBanner from '@/assets/partner-banner.jpg';
import { DynamicText } from '../../components/DynamicI18nText.client';
import AboutUs from './about-us';
import PartnerForm from './partner-form';
import styles from './contact.module.css';

const partnerBenefits = [
  { icon: TrendingUp, title: '豐厚佣金回報', description: '按成交與續費持續分成' },
  { icon: Headphones, title: '全方位培訓支援', description: '產品、銷售及實施培訓' },
  { icon: Award, title: '官方認證夥伴', description: '共享品牌與客戶資源' }
];

const Page = () => {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useProgressRouter();
  const tab = searchParams.get('tab') === 'partner' ? 'partner' : 'about';
  const banner =
    tab === 'about'
      ? ['About Us', '關於我們', '以科技推動物業管理智能化']
      : ['Partner Program', '合作夥伴加盟', '想賺取更多, 立即加入我們'];
  const setTab = (nextTab: 'about' | 'partner') => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === 'partner') params.set('tab', 'partner');
    else params.delete('tab');
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ''}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <section
        className={`${styles.content} relative -mt-16 md:-mt-25 pt-24 md:pt-28 min-h-90 md:min-h-110 flex items-center`}
      >
        <Image src={partnerBanner} alt="Cog Techs 合作夥伴" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-linear-to-r from-foreground/85 via-foreground/60 to-foreground/20" />
        <div className="w-full max-w-350 mx-auto px-4 relative z-10 py-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/20 text-primary border border-primary/40 px-3 py-1 text-xs font-semibold mb-4">
            <Handshake className="w-4 h-4" aria-hidden="true" /> {banner[0]}
          </span>
          <h1 className="text-4xl md:text-5xl font-bold text-background mb-3">
            <DynamicText text={banner[1]} />
          </h1>
          <p className="text-2xl md:text-3xl font-bold text-primary">
            <DynamicText text={banner[2]} />
          </p>
        </div>
      </section>

      <main className={`${styles.content} flex-1 pb-16 bg-linear-to-b from-primary/10 to-background`}>
        <div className="w-full max-w-350 mx-auto px-4">
          <nav aria-label="關於我們與合作夥伴" className="flex justify-center -mt-7 relative z-20 mb-10">
            <div className="inline-flex p-1 rounded-full bg-card shadow-lg border border-border">
              {(
                [
                  ['about', Info, '關於我們'],
                  ['partner', Handshake, '合作夥伴加盟']
                ] as const
              ).map(([key, Icon, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  aria-current={tab === key ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 md:px-7 py-2.5 rounded-full text-xs md:text-base whitespace-nowrap font-semibold transition-all focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 ${tab === key ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <DynamicText text={label} />
                </button>
              ))}
            </div>
          </nav>
          {tab === 'about' ? (
            <AboutUs />
          ) : (
            <>
              <div className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto relative z-10 mb-10">
                {partnerBenefits.map(({ description, icon: Icon, title }) => (
                  <div
                    key={title}
                    className="bg-card rounded-xl shadow-lg border border-border p-5 flex items-start gap-3"
                  >
                    <div className="w-10 h-10 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground">
                        <DynamicText text={title} />
                      </p>
                      <p className="text-sm text-muted-foreground">
                        <DynamicText text={description} />
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <PartnerForm />
              <p className="mt-10 text-center text-lg md:text-xl font-bold text-foreground">
                <DynamicText text="成為" /> <span className="text-primary">Cog Techs</span>{' '}
                <DynamicText text="的加盟實施夥伴" />
              </p>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default function ContactPage() {
  return (
    <Suspense>
      <Page />
    </Suspense>
  );
}
