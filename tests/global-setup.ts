import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Initialize the in-memory database once.
let dbInitialized = false;

export default async function () {
  if (dbInitialized) return;
  dbInitialized = true;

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

  const { createDbHandle, setDbHandleForTests } = await import('@/lib/db/client');
  const handle = await createDbHandle('pglite://memory');
  await handle.migrate();
  setDbHandleForTests(handle);
}
