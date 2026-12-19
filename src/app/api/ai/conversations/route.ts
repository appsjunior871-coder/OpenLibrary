import { json, protectedRoute } from '@/lib/http/api';
import { listConversations } from '@/lib/services/learning';

export const GET = protectedRoute('ai:use', async ({ req, auth }) => {
  const documentId = req.nextUrl.searchParams.get('documentId') ?? undefined;
  return json({ items: await listConversations(auth.user, documentId) });
});
