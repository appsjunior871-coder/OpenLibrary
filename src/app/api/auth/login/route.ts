import { getRequestMeta, setSessionCookie } from '@/lib/auth/session';
import { json, parseJson, route } from '@/lib/http/api';
import { publicUser } from '@/lib/http/serializers';
import { loginUser } from '@/lib/services/auth';
import { loginSchema } from '@/lib/validation/auth';

export const POST = route(async ({ req }) => {
  const body = await parseJson(req, loginSchema);
  const meta = await getRequestMeta();
  const { user, session } = await loginUser({ ...body, ...meta });
  await setSessionCookie(session.token, session.expiresAt);
  return json({ user: publicUser(user) });
});
