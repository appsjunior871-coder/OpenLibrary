import { vi } from 'vitest';
import { cookieMap, headersMap } from './mocks/next-headers-state';

// ---------------------------------------------------------------------------
// next/headers mock: in-memory cookie jar + headers that tests control.
// This file is loaded via setupFiles in vitest.config.ts and runs before tests.
// Exports cookieMap/headersMap for helpers.ts and tests to use via actAs().
// ---------------------------------------------------------------------------

const cookieStore = {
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
};

const headersStore = {
  get: (name: string) => headersMap.get(name) ?? null,
  set: (name: string, value: string) => headersMap.set(name, value),
  has: (name: string) => headersMap.has(name),
  delete: (name: string) => headersMap.delete(name),
  entries: () => headersMap.entries(),
};

// next/headers cookies() and headers() are async in Next.js 16
async function mockCookies() {
  return cookieStore;
}

async function mockHeaders() {
  return headersStore;
}

vi.mock('next/headers', () => ({
  cookies: mockCookies,
  headers: mockHeaders,
}));

// Export for tests that need to reset
export { cookieMap, headersMap } from './mocks/next-headers-state';
export { resetTestContext } from './mocks/next-headers-state';