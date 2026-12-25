import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
    dedupe: ['react', 'react-dom']
  },
  test: {
    environment: 'jsdom',
    include: [
      'tests/view-mode/*.test.{ts,tsx}',
      'lib/manual/*.test.ts',
      'lib/blog/*.test.ts',
      'app/api/admin/blog/route.test.ts',
      'app/api/admin/translation-dictionary/route.test.ts',
      'app/[[]locale]/account/forget-password/*.test.tsx',
      'app/[[]locale]/blog/*.test.tsx',
      'app/[[]locale]/contact/*.test.tsx',
      'app/api/admin/manual/route.test.ts',
      'lib/runtime-config/*.vitest.test.{ts,tsx}',
      'app/[[]locale]/feedback/*.test.tsx',
      'lib/browser-monitor/server-lifecycle.test.ts',
      'lib/server-fetch.test.ts',
      'app/api/feedback/turnstile-policy.test.ts',
      'app/api/locale/dictionary/route.test.ts',
      'app/api/page-blocks/route.test.ts',
      'app/api/admin/customers/export/route.test.ts',
      'app/components/feedback/submission-lock.test.ts'
    ],
    setupFiles: ['tests/view-mode/setup.ts']
  }
});
