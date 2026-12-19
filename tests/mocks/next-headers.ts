// Mock for next/headers - import this FIRST in test files before any @/ imports
import { vi } from 'vitest';
import { cookieMap, headersMap } from './next-headers-state';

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

vi.mock('next/headers', () => ({
  cookies: async () => cookieStore,
  headers: async () => headersStore,
}));

export { cookieMap, headersMap };