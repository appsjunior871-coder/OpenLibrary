import { getAuth } from '@/lib/auth/session';
import { errorResponse } from '@/lib/http/api';
import { Errors } from '@/lib/http/errors';
import { getStorage } from '@/lib/providers/storage';
import { getDocumentCover } from '@/lib/services/documents';
import type { NextRequest } from 'next/server';

/**
 * GET /api/documents/:id/cover — vignette de couverture.
 *
 * Contrairement au PDF lui-même, la couverture d'un document publié est
 * publique : le catalogue l'est aussi, et une vignette de 600 px n'est pas le
 * contenu. Les brouillons restent réservés à qui peut les ouvrir.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const auth = await getAuth();
    const { coverKey, publiclyVisible } = await getDocumentCover(id, auth?.user ?? null);

    const storage = getStorage();
    if (!(await storage.exists(coverKey))) throw Errors.notFound('Vignette introuvable.');
    const stream = await storage.stream(coverKey);

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': publiclyVisible ? 'public, max-age=3600' : 'private, no-store',
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
