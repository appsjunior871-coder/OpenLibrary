import { json, protectedRoute } from '@/lib/http/api';
import { getLearningSummary } from '@/lib/services/learning';

export const GET = protectedRoute('profile:manage', async ({ auth }) =>
  json(await getLearningSummary(auth.user))
);
