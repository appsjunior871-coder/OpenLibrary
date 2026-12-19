// vi.mock est hissé au moment du transform : il doit précéder TOUT import
// qui transite par session.ts → next/headers. On crée donc le mock ici.
const { cookieMap, headersObj, mockCookieStore } = vi.hoisted(() => ({
  cookieMap: new Map<string, string>(),
  headersObj: new Headers(),
  mockCookieStore: {
    get: (name: string) => ({ value: cookieMap.get(name) }),
    set: (name: string, value: string) => cookieMap.set(name, value),
    delete: (name: string) => cookieMap.delete(name),
    getAll: () => Array.from(cookieMap.entries()).map(([name, value]) => ({ name, value })),
    has: (name: string) => cookieMap.has(name),
  },
}));

vi.mock('next/headers', () => ({
  cookies: () => mockCookieStore,
  headers: () => headersObj,
}));

// Stockage Vercel Blob : le mock doit précéder l'import de VercelBlobStorageProvider
const blob = vi.hoisted(() => ({
  store: new Map<string, Buffer>(),
  calls: [] as Record<string, unknown>[],
}));

vi.mock('@vercel/blob', () => ({
  put: async (pathname: string, body: Blob, options: Record<string, unknown>) => {
    blob.calls.push({ fn: 'put', pathname, ...options });
    blob.store.set(pathname, Buffer.from(await body.arrayBuffer()));
    return { pathname, url: `https://x.private.blob.vercel-storage.com/${pathname}` };
  },
  get: async (pathname: string, options: Record<string, unknown>) => {
    blob.calls.push({ fn: 'get', pathname, ...options });
    const data = blob.store.get(pathname);
    if (!data) return null;
    return { statusCode: 200, stream: new Blob([new Uint8Array(data)]).stream() };
  },
  head: async (pathname: string) => {
    if (!blob.store.has(pathname)) throw new Error('BlobNotFoundError');
    return { pathname };
  },
  del: async (pathname: string) => {
    blob.store.delete(pathname);
  },
}));

import { hashPassword, validatePasswordStrength, verifyPassword } from '@/lib/auth/password';
import { canEditDocument, roleHas } from '@/lib/authz/permissions';
import {
  extractPagesText,
  inspectPdf,
  isTranslatableText,
  looksLikePdf,
  reconstructText,
  segmentText,
} from '@/lib/pdf/extract';
import { buildImageOnlyPdf, buildSimplePdf } from '@/lib/pdf/test-pdf';
import { buildSummaryPrompt } from '@/lib/providers/ai';
import { VercelBlobStorageProvider } from '@/lib/providers/storage';
import { DeepLProvider } from '@/lib/providers/translation/deepl';
import { LibreTranslateProvider } from '@/lib/providers/translation/libretranslate';
import { checkRateLimit, resetRateLimits } from '@/lib/rate-limit';
import { hashSegment } from '@/lib/services/translation';

describe('Mots de passe', () => {
  it('hache et vérifie avec scrypt, jamais en clair', async () => {
    const hash = await hashPassword('Correct-horse-42');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(hash).not.toContain('Correct-horse-42');
    expect(await verifyPassword('Correct-horse-42', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
    expect(await verifyPassword('x', 'garbage')).toBe(false);
  });
  it('applique la politique de robustesse', () => {
    expect(validatePasswordStrength('short1')).not.toBeNull();
    expect(validatePasswordStrength('onlyletterslong')).not.toBeNull();
    expect(validatePasswordStrength('Correct-horse-42')).toBeNull();
  });
});

describe('Permissions', () => {
  it('sépare visiteur / étudiant / contributeur / admin', () => {
    expect(roleHas('student', 'translations:use')).toBe(true);
    expect(roleHas('student', 'admin:access')).toBe(false);
    expect(roleHas('contributor', 'documents:create')).toBe(true);
    expect(roleHas('contributor', 'documents:publish')).toBe(false);
    expect(roleHas('contributor', 'users:manage')).toBe(false);
    expect(roleHas('admin', 'users:manage')).toBe(true);
    expect(canEditDocument('contributor', 'u1', 'u1')).toBe(true);
    expect(canEditDocument('contributor', 'u1', 'u2')).toBe(false);
    expect(canEditDocument('admin', 'u1', 'u2')).toBe(true);
  });
});

describe('Extraction PDF', () => {
  it('reconstruit lignes et paragraphes, ré-assemble les césures', () => {
    const items = [
      { str: 'Intro', transform: [1, 0, 0, 1, 50, 700], width: 10, height: 10 },
      { str: 'duction', transform: [1, 0, 0, 1, 80, 700], width: 10, height: 10 },
      { str: 'to algo-', transform: [1, 0, 0, 1, 50, 688], width: 10, height: 10 },
      { str: 'rithms.', transform: [1, 0, 0, 1, 50, 676], width: 10, height: 10 },
      { str: 'New paragraph here.', transform: [1, 0, 0, 1, 50, 640], width: 10, height: 10 },
    ];
    const text = reconstructText(items);
    expect(text).toBe('Introduction to algorithms.\n\nNew paragraph here.');
  });
  it('segmente par paragraphe et découpe les paragraphes trop longs', () => {
    const long = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} is here.`).join(' ');
    const segs = segmentText(`First.\n\n${long}`, 200);
    expect(segs[0]).toBe('First.');
    expect(segs.length).toBeGreaterThan(2);
    expect(segs.every(s => s.length <= 230)).toBe(true);
  });
  it('détecte le texte traduisible et les PDF', async () => {
    expect(isTranslatableText('12 34 56')).toBe(false);
    expect(isTranslatableText('This is a sentence with enough letters.')).toBe(true);
    expect(looksLikePdf(Buffer.from('%PDF-1.4 ...'))).toBe(true);
    expect(looksLikePdf(Buffer.from('GIF89a'))).toBe(false);
    const pdf = buildSimplePdf([['Hello world from OpenLibrary tests.'], ['Second page.']]);
    const info = await inspectPdf(pdf);
    expect(info.pageCount).toBe(2);
    expect(info.hasTextLayer).toBe(true);
    const texts = await extractPagesText(pdf, [2]);
    expect(texts.get(2)).toBe('Second page.');
    const scanned = await inspectPdf(buildImageOnlyPdf());
    expect(scanned.hasTextLayer).toBe(false);
    await expect(inspectPdf(Buffer.from('not a pdf at all'))).rejects.toThrow();
  });
});

describe('Cache et limites', () => {
  it("l'empreinte de segment est stable face aux espaces", () => {
    expect(hashSegment('Hello   world ')).toBe(hashSegment('Hello world'));
    expect(hashSegment('Hello world')).not.toBe(hashSegment('Hello worlds'));
  });
  it('le limiteur applique une fenêtre glissante', () => {
    resetRateLimits();
    expect(checkRateLimit('k', 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit('k', 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit('k', 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });
  it("le prompt de résumé interdit l'invention de contenu", () => {
    const { system, user } = buildSummaryPrompt({
      text: 'Body',
      language: 'fr',
      documentTitle: 'T',
      pageRange: { start: 1, end: 2 },
    });
    expect(system).toMatch(/Never invent/);
    expect(system).toContain('French');
    expect(user).toContain('pages 1 to 2');
  });
});

// ---------------------------------------------------------------------------
// Stockage Vercel Blob
// ---------------------------------------------------------------------------
// Le mock est défini en haut de fichier (vi.hoisted) pour précéder l'import
// de VercelBlobStorageProvider.

describe('Stockage Vercel Blob', () => {
  /**
   * Le magasin est privé : aucune URL publique, toute lecture passe par le
   * serveur. Ces tests vérifient le contrat que `/api/documents/:id/file`
   * attend du fournisseur, en particulier le découpage Range — Vercel Blob ne
   * documentant pas les requêtes Range, nous les traitons nous-mêmes.
   */
  const provider = new VercelBlobStorageProvider();
  const key = 'ab/abcdef12-3456-7890-abcd-ef1234567890.pdf';
  const content = Buffer.from('0123456789ABCDEF', 'utf8');

  it('écrit en accès privé, sans suffixe aléatoire', async () => {
    await provider.put(key, content);
    const put = blob.calls.find(c => c.fn === 'put');
    expect(put?.access).toBe('private');
    // La clé enregistrée en base doit rester relisible telle quelle.
    expect(put?.addRandomSuffix).toBe(false);
    expect(put?.pathname).toBe(key);
  });

  it('relit exactement les octets écrits', async () => {
    expect((await provider.get(key)).equals(content)).toBe(true);
    expect(blob.calls.some(c => c.fn === 'get' && c.access === 'private')).toBe(true);
  });

  it("découpe les requêtes Range en incluant l'octet de fin", async () => {
    // HTTP Range est inclusif aux deux bornes : 2-5 fait quatre octets.
    const stream = await provider.stream(key, { start: 2, end: 5 });
    const got = Buffer.from(await new Response(stream).arrayBuffer());
    expect(got.toString()).toBe('2345');
    expect(got.length).toBe(4);
  });

  it('renvoie tout le fichier sans Range', async () => {
    const stream = await provider.stream(key);
    const got = Buffer.from(await new Response(stream).arrayBuffer());
    expect(got.equals(content)).toBe(true);
  });

  it('signale un objet absent et refuse une clé douteuse', async () => {
    expect(await provider.exists(key)).toBe(true);
    await expect(provider.get('ab/inconnu.pdf')).rejects.toThrow();
    await expect(provider.put('../../etc/passwd', content)).rejects.toThrow(
      'Clé de stockage invalide.'
    );
    await provider.delete(key);
    expect(await provider.exists(key)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Adaptateur DeepL
// ---------------------------------------------------------------------------
// Cet adaptateur avait été écrit d'après la documentation sans jamais être
// exécuté. Ces tests figent le contrat réel de l'API v2 : hôte selon le type de
// clé, en-tête d'authentification, codes de langue, forme de la réponse et
// codes d'erreur documentés.
describe('Adaptateur DeepL', () => {
  type Captured = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

  function stubFetch(status: number, payload: unknown) {
    const seen: Captured[] = [];
    const fake = async (url: string | URL, init?: RequestInit) => {
      seen.push({
        url: String(url),
        headers: (init?.headers ?? {}) as Record<string, string>,
        body: JSON.parse(String(init?.body ?? '{}')),
      });
      return new Response(JSON.stringify(payload), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    };
    vi.stubGlobal('fetch', fake);
    return seen;
  }

  const ok = { translations: [{ detected_source_language: 'EN', text: 'Bonjour' }] };

  afterEach(() => vi.unstubAllGlobals());

  it('vise api-free.deepl.com pour une clé gratuite, api.deepl.com sinon', async () => {
    const free = stubFetch(200, ok);
    await new DeepLProvider('abc:fx', 5000).translate({
      segments: ['Hello'],
      sourceLanguage: 'en',
      targetLanguage: 'fr',
    });
    expect(free[0].url).toBe('https://api-free.deepl.com/v2/translate');

    const pro = stubFetch(200, ok);
    await new DeepLProvider('abc', 5000).translate({
      segments: ['Hello'],
      sourceLanguage: 'en',
      targetLanguage: 'fr',
    });
    expect(pro[0].url).toBe('https://api.deepl.com/v2/translate');
  });

  it("envoie l'en-tête d'authentification au format DeepL", async () => {
    const seen = stubFetch(200, ok);
    await new DeepLProvider('secret:fx', 5000).translate({
      segments: ['Hello'],
      sourceLanguage: 'en',
      targetLanguage: 'fr',
    });
    expect(seen[0].headers.Authorization).toBe('DeepL-Auth-Key secret:fx');
  });

  it('envoie la source sans variante régionale et la cible avec', async () => {
    // Le point le plus risqué : une variante en source_lang peut être refusée
    // en 400, alors que le code de base est accepté dans tous les cas.
    const seen = stubFetch(200, { translations: [{ text: 'Hello' }] });
    await new DeepLProvider('k:fx', 5000).translate({
      segments: ['Bonjour'],
      sourceLanguage: 'en',
      targetLanguage: 'en',
    });
    expect(seen[0].body.source_lang).toBe('EN');
    expect(seen[0].body.target_lang).toBe('EN-GB');
  });

  it("omet source_lang quand la langue est 'auto'", async () => {
    const seen = stubFetch(200, ok);
    await new DeepLProvider('k:fx', 5000).translate({
      segments: ['Hello'],
      sourceLanguage: 'auto',
      targetLanguage: 'fr',
    });
    expect(seen[0].body).not.toHaveProperty('source_lang');
    expect(seen[0].body.target_lang).toBe('FR');
  });

  it('lit la réponse documentée et remonte la langue détectée', async () => {
    stubFetch(200, ok);
    const res = await new DeepLProvider('k:fx', 5000).translate({
      segments: ['Hello'],
      sourceLanguage: 'auto',
      targetLanguage: 'fr',
    });
    expect(res.translations).toEqual(['Bonjour']);
    expect(res.detectedSourceLanguage).toBe('en');
  });

  it('nomme le quota épuisé et la clé refusée', async () => {
    stubFetch(456, { message: 'Quota exceeded' });
    await expect(
      new DeepLProvider('k:fx', 5000).translate({
        segments: ['Hello'],
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      })
    ).rejects.toThrow(/456.*quota/i);

    stubFetch(403, { message: 'Wrong key' });
    await expect(
      new DeepLProvider('k:fx', 5000).translate({
        segments: ['Hello'],
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      })
    ).rejects.toThrow(/403.*clé/i);
  });

  it('refuse une réponse dont le nombre de traductions ne correspond pas', async () => {
    // DeepL renvoie les traductions dans l'ordre des segments : un décalage
    // ferait associer une traduction au mauvais segment.
    stubFetch(200, { translations: [{ text: 'Bonjour' }] });
    await expect(
      new DeepLProvider('k:fx', 5000).translate({
        segments: ['Hello', 'World'],
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      })
    ).rejects.toThrow(/incomplète/i);
  });
});

describe('Adaptateur LibreTranslate', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('envoie une chaîne par segment et conserve l’ordre', async () => {
    const seen: Record<string, unknown>[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        seen.push(body);
        return new Response(JSON.stringify({ translatedText: `traduit:${body.q}` }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    const provider = new LibreTranslateProvider('https://translate.example/', 'secret', 5000);
    const result = await provider.translate({
      segments: ['Hello', 'World'],
      sourceLanguage: 'en',
      targetLanguage: 'fr',
    });

    expect(result.translations).toEqual(['traduit:Hello', 'traduit:World']);
    expect(seen).toEqual([
      { q: 'Hello', source: 'en', target: 'fr', format: 'text', api_key: 'secret' },
      { q: 'World', source: 'en', target: 'fr', format: 'text', api_key: 'secret' },
    ]);
  });

  it('rejette une réponse sans translatedText', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({}), { status: 200 }))
    );
    await expect(
      new LibreTranslateProvider('https://translate.example', '', 5000).translate({
        segments: ['Hello'],
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      })
    ).rejects.toThrow(/non exploitable/i);
  });
});
