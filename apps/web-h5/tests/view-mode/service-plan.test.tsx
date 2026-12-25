import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { expect, it, vi } from 'vitest';
import ServicePlanCatalog from '@/app/[locale]/service-plan/service-plan-catalog';
import { buildServicePlanCatalog } from '@/app/[locale]/service-plan/service-plan-data';

vi.mock('@/app/components/DynamicI18nText.client', () => ({ DynamicText: ({ text }: { text: string }) => text }));
vi.mock('@/app/hooks/use-progress-router', () => ({ useProgressRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/contexts/view-mode-context', () => ({ useViewMode: () => ({ isMobile: false }) }));

type LinkProps = ComponentProps<'a'> & { onNavigate?: () => void; prefetch?: boolean };
vi.mock('@/app/components/Link', () => ({
  default: ({ onNavigate, prefetch: _prefetch, ...props }: LinkProps) => (
    <a
      {...props}
      onClick={event => {
        event.preventDefault();
        onNavigate?.();
      }}
    />
  )
}));

it.each(['pms', 'hr'] as const)('keeps the system cards and plan switcher in sync for %s', product => {
  render(<ServicePlanCatalog product={product} {...buildServicePlanCatalog(null, product)} />);
  expect(screen.getByRole('heading', { name: '系統服務計劃' })).toBeTruthy();

  for (const system of ['pms', 'hr']) {
    const links = screen.getAllByRole('link', { name: new RegExp(system, 'i') });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link.getAttribute('href')).toBe(`/service-plan?product=${system}#plan-details`);
      expect(link.getAttribute('aria-current') === 'true').toBe(system === product);
    }
  }

  const details = document.getElementById('plan-details');
  if (!details) throw new Error('Missing plan details anchor');
  const scroll = vi.fn();
  details.scrollIntoView = scroll;
  const selectedCard = screen.getByRole('link', { name: /查看服務計劃/, current: true });
  expect(selectedCard.contains(screen.getByText('已選擇此系統'))).toBe(true);
  fireEvent.click(selectedCard);
  expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
});

it.each(['pms', 'hr'] as const)('uses the same API pricing for both system cards and the %s base plan', product => {
  const response = {
    data: {
      pms: [{ id: 1, packageName: '物業基礎版', price: 4321.5, detail: JSON.stringify({ billingMode: 'year' }) }],
      hr: [{ id: 2, packageName: '人事基礎版', price: 0, detail: { billingMode: 'month', billingLabel: '每季結算' } }]
    }
  };
  render(<ServicePlanCatalog product={product} {...buildServicePlanCatalog(response, product)} />);
  const pms = screen.getByRole('link', { name: /PMS.*查看服務計劃/ });
  const hr = screen.getByRole('link', { name: /HR.*查看服務計劃/ });
  expect(pms.textContent).toContain('$4,321.5HKD / 每年收費');
  expect(hr.textContent).toContain('$0HKD / 每季結算');
  const base = screen.getByRole('article');
  expect(base.textContent).toContain(product === 'pms' ? '$4,321.5HKD / 每年收費' : '$0HKD / 每季結算');
});

it('previews each base plan’s features and limits without truncating the selected plan details', () => {
  const product = 'pms';
  const features = [3, 1, 8, 4, 5, 2, 6, 7].map(number => `物業功能${number}`);
  const response = [
    {
      id: 1,
      bizCode: 'pms',
      packageName: '物業基礎版',
      detail: { dataCount: 37, features: [features[0], ...features] },
      additionalItems: [
        { itemType: 1, itemName: '進階報表', price: 50 },
        { itemType: 99, itemName: '無效模組', price: 5 }
      ]
    },
    { id: 2, bizCode: 'hr', packageName: '人事基礎版', detail: { dataCount: 0, features: ['假期審批'] } }
  ];
  const view = render(<ServicePlanCatalog product={product} {...buildServicePlanCatalog(response, product)} />);
  const pms = screen.getByRole('link', { name: /PMS.*查看服務計劃/ });
  const hr = screen.getByRole('link', { name: /HR.*查看服務計劃/ });
  expect(pms.textContent?.match(/物業功能\d+/g)).toEqual(features.slice(0, 7));
  expect(pms.textContent).toMatch(/\+1\s*更多功能/);
  expect(pms.textContent).toMatch(/37\s*可管理單位數/);
  expect(pms.textContent).toMatch(/1\s*可加購模組/);
  expect(hr.textContent).toContain('假期審批');
  expect(hr.textContent).not.toContain('更多功能');
  expect(hr.textContent).toMatch(/0\s*可管理員工數/);
  expect(hr.textContent).toMatch(/0\s*可加購模組/);
  const base = screen.getByRole('article');
  for (const feature of features) expect(base.textContent).toContain(feature);

  view.rerender(<ServicePlanCatalog product={product} {...buildServicePlanCatalog(null, product)} />);
  const missing = screen.getByRole('link', { name: /PMS.*查看服務計劃/ });
  expect(missing.textContent).not.toMatch(/物業功能|更多功能/);
  expect(missing.textContent).toMatch(/—\s*可管理單位數/);
  expect(missing.textContent).toMatch(/—\s*可加購模組/);
});
