// Shared state for next/headers mock - imported by vitest.config.ts, setup.ts, and helpers.ts
export const cookieMap = new Map<string, string>();
export const headersMap = new Map<string, string>();

export function resetTestContext() {
  cookieMap.clear();
  headersMap.clear();
}
