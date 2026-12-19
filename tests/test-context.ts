// Shared test request context — used by setup.ts (mock) and helpers.ts (actAs).
export const cookieMap = new Map<string, string>();
export const headersObj = new Headers();

export const mockCookieStore = {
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