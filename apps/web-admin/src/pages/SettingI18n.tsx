import { toast } from '@go-tech-frontend/ui';
import { type UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Empty, Input, Pagination, Popconfirm, Segmented, Skeleton, Tag } from 'antd';
import { ChevronRight, Languages, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  type DictionaryEntry,
  type TranslationChanges,
  languages,
  saveDictionary,
  searchDictionary
} from './translation-dictionary/api';

const dictionaries = { dynamic: '動態翻譯', 'next-intl': '頁面文案' };
const searchKey = ['translation-dictionary'];
const pageSize = 6;
type DictionaryFilter = 'all' | DictionaryEntry['dictionary'];

function entryId(entry: DictionaryEntry) {
  return `${entry.dictionary}:${entry.key}`;
}

function DictionaryTag({ dictionary }: Pick<DictionaryEntry, 'dictionary'>) {
  return <Tag color={dictionary === 'dynamic' ? 'orange' : 'blue'}>{dictionaries[dictionary]}</Tag>;
}

function resultPreview(entry: DictionaryEntry, query: string) {
  const values = [entry.source, ...Object.values(entry.translations)].filter(Boolean);
  return values.find(value => value?.toLowerCase().includes(query.toLowerCase())) ?? values[0] ?? entry.key;
}

interface DictionaryResultsProps {
  dirty: boolean;
  onSelect: (entry: DictionaryEntry) => void;
  saving: boolean;
  search: UseQueryResult<DictionaryEntry[]>;
  selection?: DictionaryEntry;
  term: string;
}

function DictionaryResults({ dirty, onSelect, saving, search, selection, term }: DictionaryResultsProps) {
  const [filter, setFilter] = useState<DictionaryFilter>('all');
  const [page, setPage] = useState(1);
  const results = search.data ?? [];
  const filteredResults = filter === 'all' ? results : results.filter(entry => entry.dictionary === filter);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filteredResults.length / pageSize)));
  const visibleResults = filteredResults.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  return (
    <Card
      className="min-w-0"
      title={<h2 className="font-semibold">搜尋結果</h2>}
      extra={
        <span aria-live="polite" className="text-sm text-muted-foreground">
          {term && !search.isFetching && !search.isError ? `${filteredResults.length} 筆` : ''}
        </span>
      }
    >
      {!term && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="搜尋動態翻譯及頁面文案" />}
      {search.isFetching && <Skeleton active title={false} paragraph={{ rows: 4 }} />}
      {!search.isFetching && search.isError && (
        <Alert
          showIcon
          type="error"
          title={search.error.message}
          action={
            <Button size="small" onClick={() => search.refetch()}>
              重試
            </Button>
          }
        />
      )}
      {!search.isFetching && search.isSuccess && (
        <div className="flex flex-col gap-4">
          {results.length > 0 && (
            <Segmented<DictionaryFilter>
              aria-label="詞典篩選"
              value={filter}
              options={[
                { label: '全部', value: 'all' },
                { label: dictionaries.dynamic, value: 'dynamic' },
                { label: dictionaries['next-intl'], value: 'next-intl' }
              ]}
              onChange={value => {
                setFilter(value);
                setPage(1);
              }}
            />
          )}
          {visibleResults.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="找不到相符的詞條" />
          ) : (
            <ul className="space-y-2">
              {visibleResults.map(entry => {
                const active = selection && entryId(selection) === entryId(entry);
                const confirmSwitch = dirty && !active;
                return (
                  <li key={entryId(entry)}>
                    <Popconfirm
                      disabled={!confirmSwitch}
                      title="捨棄未保存的修改？"
                      okText="捨棄並切換"
                      cancelText="繼續編輯"
                      onConfirm={() => onSelect(entry)}
                    >
                      <button
                        type="button"
                        disabled={saving}
                        aria-pressed={Boolean(active)}
                        onClick={() => {
                          if (!confirmSwitch) onSelect(entry);
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 ${active ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/60'}`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <DictionaryTag dictionary={entry.dictionary} />
                            <code className="break-all text-xs text-muted-foreground">{entry.key}</code>
                          </div>
                          <p className="truncate text-sm font-medium text-foreground">{resultPreview(entry, term)}</p>
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
                      </button>
                    </Popconfirm>
                  </li>
                );
              })}
            </ul>
          )}
          {filteredResults.length > pageSize && (
            <Pagination
              align="end"
              current={currentPage}
              pageSize={pageSize}
              showSizeChanger={false}
              size="small"
              total={filteredResults.length}
              onChange={setPage}
            />
          )}
        </div>
      )}
    </Card>
  );
}

function TranslationDictionaryPage() {
  const queryClient = useQueryClient();
  const [term, setTerm] = useState('');
  const [selection, setSelection] = useState<DictionaryEntry>();
  const [draft, setDraft] = useState<TranslationChanges>({});
  const editor = useRef<HTMLElement>(null);

  const search = useQuery({
    enabled: Boolean(term),
    queryKey: [...searchKey, term],
    queryFn: ({ signal }) => searchDictionary(term, signal),
    refetchOnWindowFocus: false,
    retry: false
  });
  const save = useMutation({
    mutationFn: saveDictionary,
    onSuccess(saved) {
      queryClient.setQueriesData<DictionaryEntry[]>({ queryKey: searchKey }, results =>
        results?.map(entry => (entryId(entry) === entryId(saved) ? saved : entry))
      );
      setSelection(saved);
      setDraft({});
      toast.success('譯文已保存');
    }
  });

  const dirty = Object.keys(draft).length > 0;
  const containsBlank = Object.values(draft).some(value => !value?.trim());

  function handleSearch(value: string) {
    const query = value.trim();
    if (query && query === term) search.refetch();
    else setTerm(query);
  }

  function selectEntry(entry: DictionaryEntry) {
    if (dirty && selection && entryId(selection) === entryId(entry)) return;
    save.reset();
    setSelection(entry);
    setDraft({});
    editor.current?.scrollIntoView?.({ block: 'nearest' });
  }

  function edit(locale: (typeof languages)[number]['code'], value: string) {
    if (!selection) return;
    save.reset();
    setDraft(previous => {
      const next = { ...previous };
      if (value === (selection.translations[locale] ?? '')) delete next[locale];
      else next[locale] = value;
      return next;
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5">
      <header className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Languages size={22} aria-hidden />
        </div>
        <h1 className="text-2xl font-semibold text-foreground">国际化维护</h1>
      </header>

      <Card>
        <label htmlFor="dictionary-search" className="mb-2 block text-sm font-medium text-foreground">
          搜尋詞條
        </label>
        <Input.Search
          id="dictionary-search"
          size="large"
          allowClear
          disabled={save.isPending}
          enterButton="搜尋"
          loading={search.isFetching}
          placeholder="輸入原文、譯文或詞條鍵"
          prefix={<Search size={16} className="text-muted-foreground" aria-hidden />}
          onSearch={handleSearch}
        />
      </Card>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <DictionaryResults
          key={term}
          term={term}
          search={search}
          selection={selection}
          dirty={dirty}
          saving={save.isPending}
          onSelect={selectEntry}
        />

        <section className="min-w-0" ref={editor}>
          <Card
            className="min-w-0"
            title={<h2 className="font-semibold">編輯譯文</h2>}
            extra={selection && <DictionaryTag dictionary={selection.dictionary} />}
          >
            {selection ? (
              <form
                className="space-y-4"
                onSubmit={event => {
                  event.preventDefault();
                  if (!dirty || containsBlank || save.isPending) return;
                  save.mutate({ dictionary: selection.dictionary, key: selection.key, translations: draft });
                }}
              >
                <div className="space-y-2 rounded-lg bg-muted/60 px-3 py-2.5">
                  <div className="text-xs font-medium text-muted-foreground">詞條鍵</div>
                  <code className="block break-all text-sm text-foreground">{selection.key}</code>
                  {selection.source && (
                    <p className="whitespace-pre-wrap break-words text-sm text-foreground">{selection.source}</p>
                  )}
                </div>
                {languages.map(({ code, label }) => (
                  <div className="space-y-1.5" key={code}>
                    <label htmlFor={`dictionary-${code}`} className="block text-sm font-medium text-foreground">
                      {label}
                    </label>
                    <Input.TextArea
                      id={`dictionary-${code}`}
                      disabled={save.isPending}
                      autoSize={{ minRows: 2, maxRows: 6 }}
                      value={draft[code] ?? selection.translations[code] ?? ''}
                      onChange={event => edit(code, event.target.value)}
                    />
                  </div>
                ))}
                {containsBlank && <Alert showIcon type="warning" title="修改後的譯文不可為空白" />}
                {save.isError && <Alert showIcon type="error" title={save.error.message} />}
                <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                  <Button
                    disabled={!dirty || save.isPending}
                    onClick={() => {
                      setDraft({});
                      save.reset();
                    }}
                  >
                    取消修改
                  </Button>
                  <Button type="primary" htmlType="submit" disabled={!dirty || containsBlank} loading={save.isPending}>
                    保存譯文
                  </Button>
                </div>
              </form>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="選擇一筆搜尋結果開始編輯" />
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}

export default TranslationDictionaryPage;
