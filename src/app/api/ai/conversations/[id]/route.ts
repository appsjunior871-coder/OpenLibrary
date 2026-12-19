import { json, protectedRoute } from '@/lib/http/api';
import { deleteConversation, getConversation } from '@/lib/services/learning';

export const GET = protectedRoute<{ id: string }>('ai:use', async ({ auth, params }) =>
  json(await getConversation(auth.user, params.id))
);

export const DELETE = protectedRoute<{ id: string }>('ai:use', async ({ auth, params }) => {
  const deleted = await deleteConversation(auth.user, params.id);
  return json({ conversation: deleted });
});
