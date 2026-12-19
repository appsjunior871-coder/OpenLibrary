import {
  TranslationProviderError,
  withTimeout,
  type TranslateRequest,
  type TranslationProvider,
} from './types';

/** LibreTranslate (self-hostable, open source). */
export class LibreTranslateProvider implements TranslationProvider {
  readonly name = 'libretranslate';
  readonly engineVersion = 'v1';

  constructor(
    private readonly apiUrl: string,
    private readonly apiKey: string,
    private readonly timeoutMs: number
  ) {}

  async translate(req: TranslateRequest) {
    const { signal, clear } = withTimeout(this.timeoutMs, req.signal);
    try {
      const out: string[] = [];
      for (const segment of req.segments) {
        const res = await fetch(`${this.apiUrl.replace(/\/+$/, '')}/translate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            q: segment,
            source: req.sourceLanguage,
            target: req.targetLanguage,
            format: 'text',
            ...(this.apiKey ? { api_key: this.apiKey } : {}),
          }),
          signal,
        });
        if (!res.ok) throw new TranslationProviderError(`LibreTranslate a répondu ${res.status}.`);
        const data = (await res.json()) as { translatedText?: unknown };
        if (typeof data.translatedText !== 'string') {
          throw new TranslationProviderError('Réponse LibreTranslate non exploitable.');
        }
        out.push(data.translatedText);
      }
      return { translations: out };
    } catch (err) {
      if (err instanceof TranslationProviderError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new TranslationProviderError(
          `LibreTranslate n'a pas répondu en ${this.timeoutMs} ms.`,
          err
        );
      }
      throw new TranslationProviderError("Échec de l'appel à LibreTranslate.", err);
    } finally {
      clear();
    }
  }
}
