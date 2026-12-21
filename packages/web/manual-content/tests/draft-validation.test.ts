import { describe, expect, it } from 'vitest';
import { defaultManualSettings, emptyDocument, validateManualDraft } from '../src/model';

const guide = { title: '新指南', summary: '', slug: 'guide-1', categoryId: 1, sortOrder: 0, body: emptyDocument };

describe('manual draft validation', () => {
  it.each([
    [{ title: '  ', slug: '' }, '請輸入標題。請輸入 URL 標識。'],
    [{ title: '字'.repeat(201) }, '標題不可超過 200 字。'],
    [{ summary: '字'.repeat(1001) }, '摘要不可超過 1000 字。'],
    [{ slug: 'A'.repeat(121) }, 'URL 標識不可超過 120 個字元。'],
    [{ categoryId: 0 }, '請選擇有效的所屬主題。'],
    [{ sortOrder: -1 }, '排序必須是 0 至 100000 之間的整數。'],
    [{ sortOrder: 100001 }, '排序必須是 0 至 100000 之間的整數。']
  ] as const)('explains the invalid guide field in case %#', (patch, message) => {
    expect(validateManualDraft('article', { ...guide, ...patch })).toEqual({ success: false, message });
  });

  it('summarizes nested editor errors without exposing raw issues or input', () => {
    const body = { version: 1, doc: { type: 'doc', content: [{ type: 'private' }, { type: 'html' }] } };
    expect(validateManualDraft('article', { ...guide, body })).toEqual({
      success: false,
      message: '指南正文含有不支援的格式，請移除格式後再試。'
    });
  });

  it('uses the category labels for invalid descriptions and icons', () => {
    const category = { name: '主題', desc: '字'.repeat(501), icon: 'Unknown', sortOrder: 1 };
    expect(validateManualDraft('category', category)).toEqual({
      success: false,
      message: '主題說明不可超過 500 字。請選擇有效的圖標。'
    });
  });

  it('distinguishes homepage fields from guide fields and lists errors in form order', () => {
    const settings = { ...defaultManualSettings, title: '', searchPlaceholder: '字'.repeat(101), supportButton: ' ' };
    expect(validateManualDraft('settings', settings)).toEqual({
      success: false,
      message: '請輸入首頁主標題。搜尋佔位文案不可超過 100 字。請輸入支援按鈕文案。'
    });
  });

  it('still trims valid titles and allows an empty summary and body', () => {
    expect(validateManualDraft('article', { ...guide, title: ' 新指南 ' })).toMatchObject({
      success: true,
      data: guide
    });
  });
});
