import { json, protectedRoute } from '@/lib/http/api';
import { listDocumentsWithoutCover } from '@/lib/services/documents';

/**
 * GET /api/admin/documents/covers — documents encore dépourvus de vignette.
 *
 * Le rattrapage se fait dans le navigateur de l'administrateur, seul endroit
 * qui sache rasteriser un PDF : cette route lui dit seulement quoi traiter.
 */
export const GET = protectedRoute('documents:create', async ({ auth }) => {
  const documents = await listDocumentsWithoutCover(auth.user);
  return json({ documents });
});
