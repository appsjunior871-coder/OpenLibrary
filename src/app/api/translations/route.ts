import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { translatePage } from '@/lib/services/translation';
import { translateSchema } from '@/lib/validation/activity';

/**
 * POST /api/translations
 * Translates ONE page of a document the user may access, into an active target language.
 * The PDF is never modified: the response is a comprehension layer (segments).
 */
export const POST = protectedRoute('translations:use', async ({ req, auth }) => {
  const body = await parseJson(req, translateSchema);
  // Extract client IP for rate limiting (secondary layer beyond user ID).
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    null;
  const result = await translatePage({ user: auth.user, ...body, ip });
  return json(result);
});
