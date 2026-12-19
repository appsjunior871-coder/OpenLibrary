import {
  TranslationProviderError,
  withTimeout,
  type TranslateRequest,
  type TranslationProvider,
} from './types';

/**
 * DeepL REST API v2.
 *
 * Clés gratuites : suffixe ":fx" et hôte api-free.deepl.com. La documentation
 * n'évoque pas ce suffixe, mais il distingue bien les deux offres en pratique ;
 * `TRANSLATION_API_URL` permet de forcer l'hôte si besoin.
 *
 * Limite de taille : 128 Kio par requête. `TRANSLATION_MAX_CHARS` (6000 par
 * défaut) maintient les lots très en dessous. La documentation ne fixe aucun
 * nombre maximal d'éléments dans `text`.
 */
export class DeepLProvider implements TranslationProvider {
  readonly name = 'deepl';
  readonly engineVersion = 'v2';

  constructor(
    private readonly apiKey: string,
    private readonly timeoutMs: number,
    apiUrl?: string
  ) {
    this.baseUrl = (
      apiUrl || (apiKey.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com')
    ).replace(/\/+$/, '');
  }

  private readonly baseUrl: string;

  async translate(req: TranslateRequest) {
    const { signal, clear } = withTimeout(this.timeoutMs, req.signal);
    try {
      const res = await fetch(`${this.baseUrl}/v2/translate`, {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: req.segments,
          target_lang: toTargetLang(req.targetLanguage),
          ...(req.sourceLanguage !== 'auto'
            ? { source_lang: toSourceLang(req.sourceLanguage) }
            : {}),
          preserve_formatting: true,
        }),
        signal,
      });

      if (!res.ok) {
        throw new TranslationProviderError(await describeError(res));
      }

      const data = (await res.json()) as {
        translations?: { text: string; detected_source_language?: string }[];
      };
      if (!Array.isArray(data.translations) || data.translations.length !== req.segments.length) {
        throw new TranslationProviderError(
          `Réponse DeepL incomplète : ${data.translations?.length ?? 0} traduction(s) pour ${req.segments.length} segment(s).`
        );
      }
      return {
        translations: data.translations.map(t => t.text),
        detectedSourceLanguage: data.translations[0]?.detected_source_language?.toLowerCase(),
      };
    } catch (err) {
      if (err instanceof TranslationProviderError) throw err;
      // Un dépassement de délai est la panne la plus fréquente en production :
      // la nommer explicitement évite de chercher du côté de la clé.
      if (err instanceof Error && err.name === 'AbortError') {
        throw new TranslationProviderError(`DeepL n'a pas répondu en ${this.timeoutMs} ms.`, err);
      }
      throw new TranslationProviderError("Échec de l'appel à DeepL.", err);
    } finally {
      clear();
    }
  }
}

/**
 * Message destiné aux journaux du serveur : le service ne le renvoie jamais au
 * client (voir translatePage). Les codes documentés par DeepL sont repris tels
 * quels, car ils orientent immédiatement le diagnostic.
 */
async function describeError(res: Response) {
  let detail = '';
  try {
    const body = (await res.json()) as { message?: string; error?: { message?: string } };
    detail = body.message || body.error?.message || '';
  } catch {
    // Corps absent ou non JSON : le code HTTP suffit.
  }
  const known: Record<number, string> = {
    400: 'requête invalide (ne pas réessayer)',
    403: 'clé DeepL refusée ou absente',
    413: 'requête trop volumineuse (limite 128 Kio)',
    429: 'trop de requêtes, réessayer plus tard',
    456: 'quota de caractères épuisé (ne pas réessayer)',
    500: 'erreur interne DeepL',
    504: 'service DeepL momentanément indisponible',
  };
  const label = known[res.status] ?? 'réponse inattendue';
  return `DeepL ${res.status} — ${label}${detail ? ` : ${detail}` : ''}.`;
}

/**
 * Langue SOURCE : code de base uniquement.
 *
 * La documentation ne dit pas si `source_lang` accepte les variantes
 * régionales. Envoyer le code de base est sûr dans les deux cas : il est
 * accepté quoi qu'il arrive, alors qu'une variante pourrait être rejetée en
 * 400. On retire donc tout suffixe régional.
 */
export function toSourceLang(code: string) {
  return code.split(/[-_]/)[0].toUpperCase();
}

/**
 * Langue CIBLE : les variantes régionales sont conservées.
 *
 * DeepL distingue l'anglais britannique et américain, le portugais européen et
 * brésilien. Sans variante, la cible est ambiguë ; on choisit donc une valeur
 * explicite.
 *
 * NOTE: Defaults to EN-GB for English and PT-PT for Portuguese. These are
 * arbitrary choices; consider configuring regional variants via the languages
 * table if DeepL is the chosen provider.
 */
export function toTargetLang(code: string) {
  const c = code.toLowerCase();
  if (c === 'en') return 'EN-GB';
  if (c === 'pt') return 'PT-PT';
  return c.toUpperCase();
}
