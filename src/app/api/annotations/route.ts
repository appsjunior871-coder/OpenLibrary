import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { createAnnotation, listAnnotations } from '@/lib/services/learning';
import { annotationCreateSchema } from '@/lib/validation/activity';

export const GET = protectedRoute<{ documentId?: string }>(
  'annotations:manage',
  async ({ req, auth }) => {
    const documentId = req.nextUrl.searchParams.get('documentId');
    if (!documentId) return json({ items: [] });
    return json({ items: await listAnnotations(auth.user, documentId) });
  }
);

export const POST = protectedRoute('annotations:manage', async ({ req, auth }) => {
  const body = await parseJson(req, annotationCreateSchema);
  const annotation = await createAnnotation(auth.user, body);
  return json({ annotation }, { status: 201 });
});
