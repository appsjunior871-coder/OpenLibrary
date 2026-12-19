import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { askDocument } from '@/lib/services/learning';
import { aiChatSchema } from '@/lib/validation/activity';

export const POST = protectedRoute('ai:use', async ({ req, auth }) => {
  const body = await parseJson(req, aiChatSchema);
  const result = await askDocument(auth.user, body);
  return json(result);
});
