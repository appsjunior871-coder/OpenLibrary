// ---------------------------------------------------------------------------
// Environment: isolated in-memory database, mock providers, temp storage.
// ---------------------------------------------------------------------------
import { vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Create shared maps BEFORE any imports using vi.hoisted
const { cookieMap, headersMap } = vi.hoisted(() => ({
  cookieMap: new Map<string, string>(),
  headersMap: new Map<string, string>(),
}));

// Mock next/headers with synchronous factory that closes over the hoisted maps
vi.mock('next/headers', () => {
  const createCookieStore = () => ({
    get: (name: string) => {
      const value = cookieMap.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set: (name: string, value: string, opts?: { maxAge?: number; expires?: Date }) => {
      if (
        (opts?.maxAge !== undefined && opts.maxAge <= 0) ||
        (opts?.expires && opts.expires.getTime() <= Date.now())
      ) {
        cookieMap.delete(name);
      } else {
        cookieMap.set(name, value);
      }
    },
    delete: (name: string) => cookieMap.delete(name),
    getAll: () =>
      Array.from(cookieMap.entries()).map(([name, value]) => ({ name, value })),
  });

  const createHeadersStore = () => ({
    get: (name: string) => headersMap.get(name) ?? null,
    set: (name: string, value: string) => headersMap.set(name, value),
    has: (name: string) => headersMap.has(name),
    delete: (name: string) => headersMap.delete(name),
    entries: () => headersMap.entries(),
  });

  return {
    cookies: () => createCookieStore(),
    headers: () => createHeadersStore(),
  };
});

// Now import the rest after the mock is set up
const storageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'openlibrary-test-'));
(process.env as Record<string, string>).NODE_ENV = 'test';
process.env.DATABASE_URL = 'pglite://memory';
process.env.AUTH_SECRET = 'test-secret-test-secret-test-secret-1234';
process.env.APP_URL = 'http://localhost:3000';
process.env.STORAGE_PROVIDER = 'local';
process.env.STORAGE_LOCAL_DIR = storageDir;
process.env.TRANSLATION_PROVIDER = 'mock';
process.env.AI_PROVIDER = 'mock';
process.env.OCR_PROVIDER = 'none';
process.env.TRANSLATION_MAX_CHARS = '6000';
process.env.RATE_LIMIT_TRANSLATIONS_PER_HOUR = '100';
process.env.RATE_LIMIT_SUMMARIES_PER_HOUR = '100';
process.env.RATE_LIMIT_LOGIN_PER_15MIN = '5';

// Reset env cache so getEnv() picks up the test values.
import { resetEnvCache } from '@/lib/env';
resetEnvCache();

// Initialize in-memory PGlite database and run migrations.
import { createDbHandle, setDbHandleForTests } from '@/lib/db/client';
const handle = await createDbHandle('pglite://memory');
await handle.migrate();
setDbHandleForTests(handle);

// Reset test context before each test
beforeEach(() => {
  cookieMap.clear();
  headersMap.clear();
});

// Export for helpers to use
export { cookieMap, headersMap };