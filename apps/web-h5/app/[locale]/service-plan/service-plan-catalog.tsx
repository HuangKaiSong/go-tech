'use client';

import { buttonVariants } from '@go-tech-frontend/ui';
import type { PackageBizCode, Packages } from '@go-tech/types';
import {
  ArrowRight,
  Bell,
  Building,
  Building2,
  CalendarCheck,
  CircleCheck,
  Clock,
  Droplets,
  Network,
  Receipt,
  UserCog,
  Users,
  Wallet
} from 'lucide-react';
import { useRef } from 'react';
import { DynamicText } from '@/app/components/DynamicI18nText.client';
import Link from '@/app/components/Link';
import SwipeRow from '@/app/components/SwipeRow';
import { useProgressRouter } from '@/app/hooks/use-progress-router';
import { SERVICE_PLAN_DETAILS_ID, getServicePlanDetailsHref } from '@/app/lib/product-navigation';
import { ServicePackages } from './service-packages';
import type { ServicePlanSummaries } from './service-plan-data';

const systems = [
  {
    mark: 'pms',
    label: 'COG-PMS 物業系統',
    icon: Building2,
    badge: '物業 / 租務',
    title: 'COG-PMS 物業租務管理系統',
    capacityTitle: '可管理單位數',
    features: [
      {
        icon: Building,
        title: '單位與租約',
        description: '單位、租客、合同一站管理'
      },
      {
        icon: Droplets,
        title: '水電抄錶',
        description: '自動計算費用與帳單'
      },
      {
        icon: Receipt,
        title: '收租對帳',
        description: '租單、支票列印與費用審批'
      }
    ],
    target: '業主 / 地產代理 / 物業管理公司'
  },
  {
    mark: 'hr',
    label: 'COG-HR 人力資源',
    icon: Users,
    badge: '人事 / 薪酬',
    title: 'COG-HR 人力資源管理系統',
    capacityTitle: '可管理員工數',
    features: [
      {
        icon: UserCog,
        title: '基礎版兜底',
        description: '人事管理全部功能一次到位'
      },
      {
        icon: CalendarCheck,
        title: '模塊化加購',
        description: '只為用得上的功能付費'
      },
      {
        icon: Wallet,
        title: '彈性人數',
        description: '員工人數超出可按人加購'
      }
    ],
    target: '中小企 / 連鎖店 / 多部門企業'
  }
] as const;

export default function ServicePlanCatalog({
  plan,
  product,
  summaries
}: {
  plan?: Packages;
  product: PackageBizCode;
  summaries: ServicePlanSummaries;
}) {
  const router = useProgressRouter();
  const detailsRef = useRef<HTMLDivElement>(null);
  const selectedIndex = systems.findIndex(system => system.mark === product);
  const selectedSystem = systems[selectedIndex];
  const hrAddons = summaries.hr?.addonNames.join('、');
  const descriptions = {
    pms: '按物業單位數量開通，涵蓋租約、單位、水電、會計等完整租務流程。',
    hr: `以「${summaries.hr?.packageName || '基礎版'}」為兜底套餐（包含人事管理功能）${hrAddons ? `，再按需加購${hrAddons}` : ''}。`
  };

  const handleSelectPlan = (selectedPlan: Packages) => {
    if (typeof selectedPlan.price === 'number') {
      router.push(`/select-plan/${selectedPlan.packageCode}?product=${product}`);
    }
  };

  // 同一系统只变更 hash 时，路由参数不会触发 ViewModeShell 的滚动逻辑。
  const scrollToDetails = () => detailsRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const systemLinkProps = (mark: PackageBizCode) => ({
    'aria-current': mark === product || undefined,
    href: getServicePlanDetailsHref(mark),
    onNavigate: mark === product ? scrollToDetails : undefined,
    prefetch: true
  });

  return (
    <>
      <section className="relative pt-20 pb-16 bg-gradient-to-b from-secondary/60 via-background to-background overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-16 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="container mx-auto px-4 relative">
          <div className="text-center mb-12 max-w-2xl mx-auto">
            <span className="inline-block px-4 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-widest mb-4">
              CHOOSE YOUR SYSTEM
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
              <DynamicText text="請選擇您要查看的系統" />
            </h2>
            <p className="text-muted-foreground">
              <DynamicText text="兩套系統各自獨立訂閱，選擇後即可查看完整服務計劃與功能明細，並可隨時切換比較。" />
            </p>
          </div>
          <SwipeRow
            selectedIndex={selectedIndex}
            className="flex md:grid md:grid-cols-2 gap-8 max-w-6xl mx-auto overflow-x-auto md:overflow-visible snap-x snap-mandatory px-4 md:px-0 pb-3 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0 [&>*]:basis-[85%] [&>*]:snap-center md:[&>*]:basis-auto"
          >
            {systems.map(system => {
              const selected = system.mark === product;
              const summary = summaries[system.mark];
              const limits = [
                { title: summary?.capacity ?? '—', description: system.capacityTitle },
                { title: summary?.addonNames.length ?? '—', description: '可加購模組' },
                { title: '14天', description: '免費試用' }
              ];
              return (
                <Link
                  key={system.mark}
                  {...systemLinkProps(system.mark)}
                  className={`group relative flex flex-col overflow-hidden rounded-lg border-2 text-card-foreground transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    selected
                      ? 'border-primary bg-primary/5 shadow-xl ring-2 ring-primary/20'
                      : 'border-border bg-card shadow-sm hover:border-primary/50 hover:shadow-lg'
                  }`}
                >
                  {selected && (
                    <div className="flex items-center justify-center gap-2 bg-primary py-2 text-sm font-semibold text-primary-foreground">
                      <CircleCheck className="size-4" aria-hidden="true" />
                      <DynamicText text="已選擇此系統" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 top-0 h-1 bg-[image:var(--hero-gradient)] opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex flex-1 flex-col p-8">
                    <div className="flex items-start gap-4 mb-6">
                      <div className="w-14 h-14 shrink-0 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <system.icon className="w-7 h-7 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-secondary text-[11px] font-medium text-muted-foreground mb-1">
                          {system.badge}
                        </span>
                        <h3 className="text-xl font-bold text-foreground leading-snug">{system.title}</h3>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                      <DynamicText text={descriptions[system.mark]} />
                    </p>
                    <div className="space-y-3 mb-6">
                      {system.features.map(feature => (
                        <div key={feature.title} className="flex items-start gap-3 rounded-lg p-3 bg-secondary/60">
                          <feature.icon className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-foreground">{feature.title}</p>
                            <p className="text-xs text-muted-foreground">{feature.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    {summary && summary.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-6">
                        {summary.tags.map(tag => (
                          <span
                            key={tag}
                            className="max-w-full wrap-anywhere px-2.5 py-1 rounded-full border border-border text-[11px] text-muted-foreground"
                          >
                            <DynamicText text={tag} />
                          </span>
                        ))}
                        {summary.moreCount > 0 && (
                          <span className="px-2.5 py-1 rounded-full border border-primary/30 text-[11px] text-primary">
                            +{summary.moreCount} <DynamicText text="更多功能" />
                          </span>
                        )}
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-2 mt-auto mb-6 border-y border-border py-4">
                      {limits.map(limit => (
                        <div key={limit.description} className="min-w-0 wrap-anywhere text-center">
                          <p className="text-lg font-bold text-primary">
                            {typeof limit.title === 'string' ? <DynamicText text={limit.title} /> : limit.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            <DynamicText text={limit.description} />
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-end justify-between mb-5">
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">適合：{system.target}</p>
                        <p className="text-2xl font-bold text-foreground">
                          {summary ? (
                            <>
                              ${summary.price ?? '—'}
                              <span className="text-xs font-normal text-muted-foreground ml-1">
                                HKD / <DynamicText text={summary.billingLabel} />
                              </span>
                            </>
                          ) : (
                            '—'
                          )}
                        </p>
                      </div>
                    </div>
                    <span
                      className={buttonVariants({
                        variant: selected ? 'default' : 'outline',
                        className: 'w-full group-hover:shadow-lg'
                      })}
                    >
                      <DynamicText text="查看服務計劃" />
                      <ArrowRight className="ml-2 size-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </SwipeRow>
        </div>
      </section>
      <section className="border-t border-border bg-background pt-10 pb-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-6xl text-center">
            <h2 className="mb-3 text-3xl font-bold text-foreground">
              <DynamicText text="系統服務計劃" />
            </h2>
            <p className="mb-6 text-muted-foreground">
              <DynamicText text="切換系統，查看基礎套餐及附加模組" />
            </p>
            <nav
              className="inline-flex max-w-full items-center justify-center rounded-full bg-muted p-1.5 text-muted-foreground"
              aria-label="切換服務計劃系統"
            >
              {systems.map(system => (
                <Link
                  key={system.mark}
                  {...systemLinkProps(system.mark)}
                  className={`inline-flex min-h-11 items-center justify-center rounded-full px-3 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring @max-[22rem]/view:px-2 @max-[22rem]/view:text-xs sm:px-6 ${
                    system.mark === product ? 'bg-primary text-primary-foreground shadow' : 'hover:text-foreground'
                  }`}
                >
                  <DynamicText text={system.label} />
                </Link>
              ))}
            </nav>
          </div>
          <div key={product} className="mt-8">
            <div
              ref={detailsRef}
              id={SERVICE_PLAN_DETAILS_ID}
              data-scroll-block="center"
              className={`mx-auto scroll-mb-16 text-center md:scroll-mb-25 ${product === 'hr' ? 'max-w-4xl' : 'max-w-2xl'}`}
            >
              <h3 className="text-2xl font-bold text-foreground mb-2 @max-[22rem]/view:text-xl">
                <DynamicText text={selectedSystem.title} />
              </h3>
              <p className="text-muted-foreground text-sm">
                <DynamicText text={descriptions[product]} />
              </p>
            </div>
            {plan ? (
              <ServicePackages plan={plan} product={product} onSelect={handleSelectPlan} />
            ) : (
              <div className="mx-auto max-w-4xl rounded-2xl border border-dashed border-border bg-muted/30 px-8 py-16 my-16 text-center">
                <h2 className="text-2xl font-bold text-foreground">
                  <DynamicText text={product === 'hr' ? 'HR 套餐資料準備中' : 'PMS 套餐資料準備中'} />
                </h2>
              </div>
            )}
          </div>
          <div className="max-w-6xl mx-auto grid sm:grid-cols-3 gap-4">
            <div className="flex items-start gap-3 p-5 rounded-xl bg-card border border-border">
              <Clock className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  <DynamicText text="14 天免費試用" />
                </p>
                <p className="text-xs text-muted-foreground">
                  <DynamicText text="無需信用卡，隨時開通" />
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-5 rounded-xl bg-card border border-border">
              <Network className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  <DynamicText text="彈性升級" />
                </p>
                <p className="text-xs text-muted-foreground">
                  <DynamicText text="版本之間可隨時升級，按剩餘期折算" />
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-5 rounded-xl bg-card border border-border">
              <Bell className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  <DynamicText text="專人支援" />
                </p>
                <p className="text-xs text-muted-foreground">
                  <DynamicText text="開通後提供教學與客服跟進" />
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
