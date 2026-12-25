import { billingLabels, formatPackagePrice, getHrFeatureGroups, getPmsFeatureGroups } from '@go-tech/package-ui/model';
import type { PackageCardPlan } from '@go-tech/package-ui/model';
import type { PackageBizCode, Packages } from '@go-tech/types';
import { getFeaturedPlan, toPackageCardPlan } from '@/app/lib/package-card-plan';
import { buildPackageCatalog } from '@/app/lib/package-catalog';

const maxVisibleTags = 7;

function getFeatureTags({ features, menu }: PackageCardPlan, product: PackageBizCode) {
  const getGroups = product === 'hr' ? getHrFeatureGroups : getPmsFeatureGroups;
  const names =
    Array.isArray(features) && features.length
      ? features
      : getGroups(Array.isArray(menu) ? menu : []).flatMap(group =>
          group.features.length ? group.features : [group.title]
        );
  const tags = [...new Set(names.map(name => (typeof name === 'string' ? name.trim() : '')).filter(Boolean))];
  return { tags: tags.slice(0, maxVisibleTags), moreCount: Math.max(0, tags.length - maxVisibleTags) };
}

function getBasePlan(plans: Packages[], product: PackageBizCode) {
  const basePlans = plans.filter(item => !('packageKind' in item) || item.packageKind !== 'addon');
  const plan = getFeaturedPlan(basePlans);
  if (!plan) return;

  const card = toPackageCardPlan(plan);
  const { billingLabel, billingMode, capacityLabel, count, price } = card;
  const customCapacity = typeof capacityLabel === 'string' ? capacityLabel.trim() : '';
  const capacity =
    customCapacity || (typeof count === 'number' && Number.isSafeInteger(count) && count >= 0 ? count : undefined);
  const customLabel = typeof billingLabel === 'string' ? billingLabel.trim() : '';
  const period =
    customLabel ||
    (typeof billingMode === 'string' && Object.hasOwn(billingLabels, billingMode) ? billingLabels[billingMode] : '—');

  return {
    // 详情卡也使用同一周期，缺少配置时避免回退到默认月付。
    plan: { ...plan, detail: { ...plan.detail, billingLabel: period } },
    summary: {
      ...getFeatureTags(card, product),
      addonNames: (plan.additionalItems ?? []).map(addon => addon.itemName),
      billingLabel: period,
      capacity,
      packageName: plan.packageName,
      price: formatPackagePrice(price)
    }
  };
}

export function buildServicePlanCatalog(response: unknown, product: PackageBizCode) {
  const catalog = buildPackageCatalog(response);
  const basePlans = { hr: getBasePlan(catalog.hr, 'hr'), pms: getBasePlan(catalog.pms, 'pms') };
  return {
    plan: basePlans[product]?.plan,
    summaries: { hr: basePlans.hr?.summary, pms: basePlans.pms?.summary }
  };
}

export type ServicePlanSummaries = ReturnType<typeof buildServicePlanCatalog>['summaries'];

type DisplayFeature = {
  menuIcon?: string;
  menuId: number | string;
  menuTitle: string;
};

export type ExtendedPackages = Packages & {
  newFeatures: { icon?: string; label: string }[];
  newPackageItemList: DisplayFeature[];
  upgradeNote: string | null;
};

function getDisplayFeatures(plan: Packages): DisplayFeature[] {
  if (plan.detail?.features?.length) {
    return [...new Set(plan.detail.features)].map(label => ({
      menuId: `feature:${label}`,
      menuTitle: label
    }));
  }
  return (plan.detail?.menu ?? []).filter(item => item.level <= 1);
}

/** 保持接口顺序，只与前一个套餐比较；不修改原始套餐及 detail。 */
export function buildServicePlans(plans: readonly Packages[]): ExtendedPackages[] {
  const displayFeatures = plans.map(getDisplayFeatures);
  return plans.map((plan, index) => {
    const previous = plans[index - 1];
    const features = displayFeatures[index];
    if (!previous) {
      return { ...plan, newFeatures: [], newPackageItemList: features, upgradeNote: null };
    }

    const previousIds = new Set(displayFeatures[index - 1].map(feature => feature.menuId));
    const newFeatures: ExtendedPackages['newFeatures'] = [];
    const newPackageItemList: DisplayFeature[] = [];
    for (const feature of features) {
      if (previousIds.has(feature.menuId)) newPackageItemList.push(feature);
      else newFeatures.push({ label: feature.menuTitle, icon: feature.menuIcon });
    }

    const priceDiff = plan.price - previous.price;
    const countDiff = (plan.detail?.dataCount ?? 0) - (previous.detail?.dataCount ?? 0);
    const countUnit = plan.bizCode === 'hr' ? '名員工' : '個單位';
    const capacityNote = countDiff > 0 ? `，增加${countDiff}${countUnit}` : '';
    const upgradeNote = priceDiff > 0 ? `(加$${priceDiff}從${previous.packageName}升級${capacityNote})` : null;

    return { ...plan, newFeatures, newPackageItemList, upgradeNote };
  });
}
