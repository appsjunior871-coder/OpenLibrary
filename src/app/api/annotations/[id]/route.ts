import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { deleteAnnotation, updateAnnotation } from '@/lib/services/learning';
import { annotationUpdateSchema } from '@/lib/validation/activity';

type Params = { id: string };

export const PATCH = protectedRoute<Params>('annotations:manage', async ({ req, auth, params }) => {
  const body = await parseJson(req, annotationUpdateSchema);
  const annotation = await updateAnnotation(auth.user, params.id, body);
  return json({ annotation });
});

export const DELETE = protectedRoute<Params>('annotations:manage', async ({ auth, params }) => {
  const deleted = await deleteAnnotation(auth.user, params.id);
  return json({ annotation: deleted });
});
