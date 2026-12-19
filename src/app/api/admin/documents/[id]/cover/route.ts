import { getRequestMeta } from '@/lib/auth/session';
import { json, protectedRoute } from '@/lib/http/api';
import { Errors } from '@/lib/http/errors';
import { setDocumentCover, toPublicDocument } from '@/lib/services/documents';

/** Au-delà, la requête est refusée avant lecture du corps. */
const MAX_BODY = 512 * 1024;

/**
 * PUT /api/admin/documents/:id/cover — corps : un JPEG brut.
 *
 * La vignette est rendue par le navigateur, qui dispose d'un canevas, puis
 * envoyée ici. Sert aussi bien au dépôt d'un nouveau document qu'au rattrapage
 * des documents déjà en base.
 */
export const PUT = protectedRoute<{ id: string }>(
  'documents:edit-own',
  async ({ req, params, auth }) => {
    const declared = Number(req.headers.get('content-length') ?? '0');
    if (declared > MAX_BODY)
      throw Errors.payloadTooLarge('La vignette dépasse la taille autorisée.');

    const buffer = Buffer.from(await req.arrayBuffer());
    if (buffer.length > MAX_BODY)
      throw Errors.payloadTooLarge('La vignette dépasse la taille autorisée.');

    const meta = await getRequestMeta();
    const updated = await setDocumentCover(auth.user, params.id, buffer, meta.ip);
    return json({ document: toPublicDocument(updated) });
  }
);
