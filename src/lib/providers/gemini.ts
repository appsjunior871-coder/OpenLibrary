/**
 * Modèle par défaut. Deux pièges ont été rencontrés en conditions réelles :
 *
 * 1. Un modèle épinglé finit par être retiré. `gemini-2.5-flash` figurait
 *    encore dans la liste des modèles tout en refusant les appels des
 *    nouveaux comptes : « no longer available to new users » (404).
 * 2. L'alias `gemini-flash-latest` corrige le premier piège mais pointe vers
 *    un modèle à réflexion : mesuré à 36,7 s sur un résumé de taille réaliste,
 *    contre 5,9 s ici, soit au-delà de AI_TIMEOUT_MS.
 *
 * On épingle donc un modèle courant et rapide. À revérifier si l'API renvoie
 * un 404 : le message d'erreur de Google nomme le remplaçant, et il est
 * désormais recopié dans les journaux du serveur. AI_MODEL permet de changer
 * de modèle sans toucher au code.
 */
export const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash';
export const GEMINI_DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

export class GeminiHttpError extends Error {
  constructor(
    readonly status: number,
    /** Message renvoyé par l'API, pour les journaux du serveur uniquement. */
    readonly detail?: string
  ) {
    super(`Gemini HTTP ${status}${detail ? ` : ${detail}` : ''}`);
    this.name = 'GeminiHttpError';
  }
}

export type GeminiGenerateOptions = {
  apiKey: string;
  model: string;
  baseUrl?: string;
  system: string;
  user: string;
  temperature: number;
  json?: boolean;
  signal?: AbortSignal;
};

/**
 * Calls the Gemini `generateContent` endpoint and returns the concatenated text
 * of the first candidate, or null when the model returned no text (e.g. blocked).
 * The key is sent in the `x-goog-api-key` header, never in the URL.
 */
export async function geminiGenerateText(opts: GeminiGenerateOptions): Promise<string | null> {
  const base = (opts.baseUrl || GEMINI_DEFAULT_BASE_URL).replace(/\/$/, '');
  const res = await fetch(`${base}/models/${encodeURIComponent(opts.model)}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': opts.apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: [{ role: 'user', parts: [{ text: opts.user }] }],
      generationConfig: {
        temperature: opts.temperature,
        ...(opts.json ? { responseMimeType: 'application/json' } : {}),
      },
    }),
    signal: opts.signal,
  });
  if (!res.ok) {
    // Le message de Google nomme la cause (modèle retiré, quota, clé refusée) ;
    // sans lui, un 404 nu envoie chercher au mauvais endroit.
    let detail: string | undefined;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      detail = body.error?.message;
    } catch {
      // Corps absent ou non JSON : le code HTTP suffit.
    }
    throw new GeminiHttpError(res.status, detail);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map(p => p.text ?? '')
    .join('')
    .trim();
  return text || null;
}
