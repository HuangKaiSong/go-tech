import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Packages } from '@go-tech/types';
import { buildServicePlanCatalog, buildServicePlans } from './service-plan-data';

const plan = (overrides: Partial<Packages> = {}): Packages => ({
  id: 1,
  packageName: '基礎版',
  price: 100,
  bizCode: 'pms',
  ...overrides
});

test('使用展示配置中的计费文案，缺少基础套餐时不借用另一系统的价格', () => {
  const response = {
    data: [
      plan({ displayConfig: { billingLabel: '每半年付費' } }),
      { ...plan({ id: 2, bizCode: 'hr' }), packageKind: 'addon' }
    ]
  };
  const { plan: selected, summaries } = buildServicePlanCatalog(response, 'hr');
  assert.equal(selected, undefined);
  assert.equal(summaries.hr, undefined);
  assert.equal(summaries.pms?.price, '100');
  assert.equal(summaries.pms?.billingLabel, '每半年付費');
});

test('缺少价格或周期时不推断金额和计费方式', () => {
  const { plan: selected, summaries } = buildServicePlanCatalog([{ id: 1, packageName: '未配置' }], 'pms');
  assert.equal(summaries.pms?.price, null);
  assert.equal(summaries.pms?.billingLabel, '—');
  assert.equal(summaries.pms?.capacity, undefined);
  assert.deepEqual(summaries.pms?.tags, []);
  assert.equal(selected?.detail.billingLabel, '—');
});

test('两张系统卡按各自基础套餐的菜单层级提取功能，只统计详情中的有效加购项', () => {
  const response = {
    data: {
      pms: [
        {
          ...plan(),
          unitCount: 999,
          detail: JSON.stringify({
            dataCount: 45,
            menu: [
              { menuId: 1, menuTitle: '租務部', level: 0 },
              { menuId: 2, menuTitle: '租約', level: 1, parentId: 1 },
              { menuId: 3, menuTitle: '新增', level: 2, parentId: 2 }
            ]
          }),
          additionalItems: [
            { itemType: 3, itemName: '增加額度', price: 5 },
            { itemType: 2, itemName: '財務', price: 10 },
            { itemType: 2, itemName: '缺少價格' }
          ]
        }
      ],
      hr: [
        {
          ...plan({ id: 2 }),
          detail: {
            dataCount: 12,
            menu: [
              { menuId: 11, menuTitle: '人事部', level: 1 },
              { menuId: 12, menuTitle: '員工管理', level: 2, parentId: 11 },
              { menuId: 13, menuTitle: '入職', level: 3, parentId: 12 },
              { menuId: 14, menuTitle: '編輯', level: 4, parentId: 13 }
            ]
          }
        }
      ]
    }
  };
  const { plan: selected, summaries } = buildServicePlanCatalog(response, 'pms');
  assert.deepEqual(summaries.pms?.tags, ['租約']);
  assert.equal(summaries.pms?.capacity, 45);
  assert.deepEqual(summaries.pms?.addonNames, ['財務', '增加額度']);
  assert.equal(summaries.pms?.addonNames.length, selected?.additionalItems?.length);
  assert.deepEqual(summaries.hr?.tags, ['員工管理', '入職']);
  assert.equal(summaries.hr?.capacity, 12);
  assert.deepEqual(summaries.hr?.addonNames, []);
});

test('沿用基础套餐的展示配置，去除空白和重复标签', () => {
  const { summaries } = buildServicePlanCatalog(
    [
      plan({
        detail: { dataCount: 30 },
        displayConfig: { capacityLabel: '按需開通', features: ['考勤', '  ', ' 考勤 ', '報表'] }
      })
    ],
    'pms'
  );
  assert.equal(summaries.pms?.capacity, '按需開通');
  assert.deepEqual(summaries.pms?.tags, ['考勤', '報表']);
  assert.equal(summaries.pms?.moreCount, 0);
});

test('features 优先，新增功能只显示一次且不修改输入', () => {
  const plans = [
    plan({ detail: { features: ['合約'], dataCount: 10 } }),
    plan({ id: 2, price: 200, detail: { features: ['合約', '收租'], dataCount: 20 } })
  ];
  const before = structuredClone(plans);
  const result = buildServicePlans(plans);
  assert.deepEqual(
    result[0].newPackageItemList.map(item => item.menuTitle),
    ['合約']
  );
  assert.deepEqual(
    result[1].newPackageItemList.map(item => item.menuTitle),
    ['合約']
  );
  assert.deepEqual(
    result[1].newFeatures.map(item => item.label),
    ['收租']
  );
  assert.equal(result[1].upgradeNote, '(加$100從基礎版升級，增加10個單位)');
  assert.deepEqual(plans, before);
});

test('features 为空时使用菜单，过滤按钮并按 menuId 比较', () => {
  const menu = [
    { menuId: 1, menuTitle: '管理', menuIcon: 'settings', level: 1 },
    { menuId: 2, menuTitle: '新增', menuIcon: '', level: 2 }
  ];
  const result = buildServicePlans([
    plan({ detail: { menu } }),
    plan({ detail: { features: [], menu: [...menu, { ...menu[0], menuId: 3, menuTitle: '租客' }] } })
  ]);
  assert.equal(result[0].newPackageItemList.length, 1);
  assert.deepEqual(result[1].newFeatures, [{ label: '租客', icon: 'settings' }]);
});

test('完全不同的功能不会回填到已有功能；HR 使用员工数量', () => {
  const result = buildServicePlans([
    plan({ detail: { features: ['A'], dataCount: 10 } }),
    plan({ bizCode: 'hr', price: 200, detail: { features: ['B'], dataCount: 20 } })
  ]);
  assert.deepEqual(result[1].newPackageItemList, []);
  assert.match(result[1].upgradeNote ?? '', /增加10名員工/);
});

test('处理空套餐、缺失配置和数量减少', () => {
  assert.deepEqual(buildServicePlans([]), []);
  assert.deepEqual(buildServicePlans([plan()])[0].newPackageItemList, []);
  const result = buildServicePlans([
    plan({ detail: { dataCount: 10 } }),
    plan({ price: 200, detail: { dataCount: 5 } })
  ]);
  assert.equal(result[1].upgradeNote, '(加$100從基礎版升級)');
});
