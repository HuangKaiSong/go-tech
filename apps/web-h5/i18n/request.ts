import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import type { RequestConfig } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { configValue } from '@/lib/runtime-config/server';
import { loadLocale } from '../locales';
import { routing } from './routing';

export default getRequestConfig(async ({ locale, requestLocale }) => {
  const resolvedLocale = locale ?? (await requestLocale);
  if (!hasLocale(routing.locales, resolvedLocale)) notFound();

  const messages = loadLocale(resolvedLocale);

  return {
    timeZone: await configValue('GO_TECH_TIMEZONE'),
    locale: resolvedLocale,
    // The legal pages also read arrays via t.raw(), which the next-intl type does not model.
    messages: messages as RequestConfig['messages']
  };
});
