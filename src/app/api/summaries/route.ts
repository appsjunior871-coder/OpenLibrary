import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { summarizeRange } from '@/lib/services/summary';
import { summarySchema } from '@/lib/validation/activity';

export const POST = protectedRoute('summaries:use', async ({ req, auth }) => {
  const body = await parseJson(req, summarySchema);
  const result = await summarizeRange({ user: auth.user, ...body });
  return json(result);
});
