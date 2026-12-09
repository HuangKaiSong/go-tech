import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea
} from '@go-tech-frontend/ui';
import { PackageCard } from '@go-tech/package-ui';
import { formatPackagePrice, getAddonBillingLabel, getAddonCount, toAddonCardPlan } from '@go-tech/package-ui/model';
import type { PackageBizCode } from '@go-tech/types';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import type { PackageAddonItem } from '@/mocks/packages';
import { FormField, NumberField } from './package-fields';
import { PackageMenuEditor } from './package-menu-editor';
import { addonItemTypes, entryCountFields, getAddonQuotaIssue, isValidCount, splitFeatures } from './package-model';
import type { MenuNode } from './package-model';

type AddonFormValue = {
  bizCode?: PackageBizCode;
  detail: PackageAddonItem['detail'];
  id?: number;
  itemName: string;
  itemType: string;
  price: number;
};

const createAddon = (): AddonFormValue => ({
  detail: { dataCount: 0, features: [], menu: [], packageKind: 'addon', summary: '' },
  itemName: '',
  itemType: '3',
  price: 0
});

const legacyTypeLabels: Partial<Record<number, string>> = { 4: '条目', 5: '容量' };
const usesMenu = (itemType: number) => itemType === 2;
const usesQuantity = (itemType: number) => addonItemTypes.includes(itemType) && !usesMenu(itemType);
const usesEntryCounts = (itemType: number) => itemType === 4 || itemType === 6;

const getAddonFormError = ({ detail, itemName, itemType, price }: PackageAddonItem) => {
  const requiresQuantity = usesQuantity(itemType);
  if (!itemName) return '請輸入功能名稱';
  if (itemName.length > 30) return '功能名稱不可超過 30 字';
  if (!addonItemTypes.includes(itemType)) return '請選擇有效的功能類型';
  const quotaIssue = getAddonQuotaIssue(detail, itemType);
  if (quotaIssue) return quotaIssue.message;
  if (requiresQuantity && !isValidCount(detail.dataCount)) return '數量必須為非負整數';
  if (usesMenu(itemType) && !detail.menu?.length) return '請至少綁定一項菜單';
  if (!Number.isFinite(price) || price < 0) return '價格必須為有效的非負金額';
  const cents = Math.round(price * 100);
  if (Math.abs(price * 100 - cents) > 0.000001) return '價格最多保留兩位小數';
  if (requiresQuantity && !Number.isSafeInteger(detail.dataCount * cents)) return '數量與價格的計算結果過大';
  return null;
};

const parseAddonFormValue = (
  formValue: AddonFormValue,
  featuresText: string,
  bizCode: PackageBizCode
): { error: string } | { value: PackageAddonItem } => {
  const itemType = Number(formValue.itemType);
  const detail: PackageAddonItem['detail'] = {
    ...formValue.detail,
    billingLabel: formValue.detail.billingLabel?.trim(),
    dataCount: usesQuantity(itemType) ? (getAddonCount(formValue.detail, itemType) ?? 0) : 0,
    features: splitFeatures(featuresText),
    menu: usesMenu(itemType) ? (formValue.detail.menu ?? []) : [],
    packageKind: 'addon',
    summary: formValue.detail.summary?.trim() ?? ''
  };
  if (!usesEntryCounts(itemType)) {
    for (const { key } of entryCountFields) delete detail[key];
  }
  const value = { ...formValue, bizCode, detail, itemName: formValue.itemName.trim(), itemType };
  const error = getAddonFormError(value);
  return error ? { error } : { value };
};

export function PackageAddonsEditor({
  additionalItems,
  onChange,
  product,
  tree
}: {
  additionalItems: PackageAddonItem[];
  onChange: (values: PackageAddonItem[]) => void;
  product: PackageBizCode;
  tree: MenuNode[];
}) {
  const [open, setOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formValue, setFormValue] = useState<AddonFormValue>(createAddon);
  const [featuresText, setFeaturesText] = useState('');
  const [error, setError] = useState('');
  const fieldPrefix = useId();
  const itemType = Number(formValue.itemType);
  const requiresQuantity = usesQuantity(itemType);
  const combinedQuota = itemType === 6;
  const billingLabel = getAddonBillingLabel(toAddonCardPlan({ ...formValue, itemType }, product));

  const closeDialog = () => {
    setOpen(false);
    setEditingIndex(null);
    setFormValue(createAddon());
    setFeaturesText('');
    setError('');
  };

  const startCreate = () => {
    setEditingIndex(null);
    setFormValue(createAddon());
    setFeaturesText('');
    setError('');
    setOpen(true);
  };

  const startEdit = (index: number) => {
    const addon = additionalItems[index];
    setEditingIndex(index);
    setFormValue({
      ...addon,
      detail: { ...addon.detail, menu: [...(addon.detail.menu ?? [])] },
      itemType: String(addon.itemType)
    });
    setFeaturesText(addon.detail.features?.join('\n') ?? '');
    setError('');
    setOpen(true);
  };

  const handleSave = () => {
    const result = parseAddonFormValue(formValue, featuresText, product);
    if ('error' in result) return setError(result.error);
    onChange(
      editingIndex === null
        ? [...additionalItems, result.value]
        : additionalItems.map((addon, index) => (index === editingIndex ? result.value : addon))
    );
    closeDialog();
  };

  return (
    <div className="space-y-3">
      {additionalItems.map((addon, index) => {
        return (
          <article key={addon.id ?? `${addon.itemName}-${index}`} aria-label={addon.itemName} className="min-w-0">
            <PackageCard
              product={product}
              preview
              plan={toAddonCardPlan(addon, product)}
              addonActions={
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 bg-card/90"
                    aria-label={`編輯 ${addon.itemName}`}
                    onClick={() => startEdit(index)}
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 bg-card/90 text-destructive"
                    aria-label={`刪除 ${addon.itemName}`}
                    onClick={() => onChange(additionalItems.filter((_item, itemIndex) => itemIndex !== index))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </>
              }
            />
          </article>
        );
      })}

      <Button type="button" variant="outline" className="h-14 w-full border-dashed text-primary" onClick={startCreate}>
        <Plus aria-hidden="true" />
        新增附加功能
      </Button>

      <Dialog open={open} onOpenChange={nextOpen => (nextOpen ? setOpen(true) : closeDialog())}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingIndex === null ? '新增附加功能' : '編輯附加功能'}</DialogTitle>
            <DialogDescription>設定附加功能的展示內容、類型與計費資訊</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label htmlFor={`${fieldPrefix}-name`} className="text-xs text-muted-foreground">
                功能名稱
              </label>
              <Input
                id={`${fieldPrefix}-name`}
                maxLength={30}
                required
                value={formValue.itemName}
                onChange={event => {
                  setFormValue(previous => ({ ...previous, itemName: event.target.value }));
                  setError('');
                }}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${fieldPrefix}-summary`} className="text-xs text-muted-foreground">
                摘要
              </label>
              <Textarea
                id={`${fieldPrefix}-summary`}
                maxLength={120}
                rows={2}
                value={formValue.detail.summary ?? ''}
                onChange={event => {
                  setFormValue(previous => ({
                    ...previous,
                    detail: { ...previous.detail, summary: event.target.value }
                  }));
                  setError('');
                }}
                placeholder="例如：考勤、假期與審批一站處理"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${fieldPrefix}-features`} className="text-xs text-muted-foreground">
                展示賣點（每行一項）
              </label>
              <Textarea
                id={`${fieldPrefix}-features`}
                rows={4}
                value={featuresText}
                onChange={event => {
                  setFeaturesText(event.target.value);
                  setError('');
                }}
                placeholder={'行政管理\n打卡管理\n假期設定'}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${fieldPrefix}-type`} className="text-xs text-muted-foreground">
                功能類型
              </label>
              <Select
                value={formValue.itemType}
                onValueChange={value => {
                  setFormValue(previous => ({
                    ...previous,
                    itemType: value,
                    detail: combinedQuota ? { ...previous.detail, capacitySize: undefined } : previous.detail
                  }));
                  setError('');
                }}
              >
                <SelectTrigger id={`${fieldPrefix}-type`}>
                  <SelectValue>{legacyTypeLabels[itemType]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">權限</SelectItem>
                  <SelectItem value="3">數量</SelectItem>
                  {/* <SelectItem value="4">条目</SelectItem> */}
                  {/* <SelectItem value="5">容量</SelectItem> */}
                  <SelectItem value="6">容量/条目</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className={requiresQuantity ? 'grid grid-cols-2 gap-4' : undefined}>
              {combinedQuota && (
                <NumberField
                  id={`${fieldPrefix}-capacity`}
                  label="容量"
                  byte
                  required
                  value={formValue.detail.capacitySize}
                  onChange={value => {
                    setFormValue(previous => ({
                      ...previous,
                      detail: { ...previous.detail, capacitySize: value }
                    }));
                    setError('');
                  }}
                />
              )}
              {usesEntryCounts(itemType) &&
                entryCountFields.map(({ key, label }) => (
                  <NumberField
                    key={key}
                    id={`${fieldPrefix}-${key}`}
                    label={label}
                    required={combinedQuota}
                    value={formValue.detail[key]}
                    onChange={value => {
                      setFormValue(previous => ({
                        ...previous,
                        detail: { ...previous.detail, [key]: value, dataCount: 0 }
                      }));
                      setError('');
                    }}
                  />
                ))}
              {requiresQuantity && !usesEntryCounts(itemType) && (
                <NumberField
                  id={`${fieldPrefix}-count`}
                  label="數量"
                  required
                  value={formValue.detail.dataCount}
                  onChange={value => {
                    setFormValue(previous => ({
                      ...previous,
                      detail: { ...previous.detail, dataCount: value ?? 0 }
                    }));
                    setError('');
                  }}
                />
              )}
              <NumberField
                id={`${fieldPrefix}-price`}
                label={requiresQuantity ? '單價' : '價格'}
                required
                price
                value={formValue.price}
                onChange={value => {
                  setFormValue(previous => ({ ...previous, price: value ?? 0 }));
                  setError('');
                }}
              />
            </div>
            <FormField id={`${fieldPrefix}-billing-label`} label="自訂計費說明">
              <Input
                id={`${fieldPrefix}-billing-label`}
                placeholder="留空時依功能類型顯示"
                value={formValue.detail.billingLabel ?? ''}
                onChange={event => {
                  setFormValue(previous => ({
                    ...previous,
                    detail: { ...previous.detail, billingLabel: event.target.value }
                  }));
                  setError('');
                }}
              />
            </FormField>
            <div className="rounded-lg bg-primary/5 px-4 py-3 text-sm">
              <output aria-live="polite" className="break-words font-semibold tabular-nums text-primary">
                +${formatPackagePrice(formValue.price) ?? '—'} HKD / {billingLabel}
              </output>
            </div>
            {usesMenu(itemType) && (
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-medium">綁定菜單</p>
                  <p className="text-xs text-muted-foreground">選擇此附加功能包含的菜單與操作</p>
                </div>
                {tree.length ? (
                  <PackageMenuEditor
                    menu={formValue.detail.menu ?? []}
                    tree={tree}
                    onChange={menu => {
                      setFormValue(previous => ({ ...previous, detail: { ...previous.detail, menu } }));
                      setError('');
                    }}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">此系統暫無可選功能</p>
                )}
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog}>
              取消
            </Button>
            <Button type="button" onClick={handleSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
