import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { createQuiz } from '@/lib/services/learning';
import { quizCreateSchema } from '@/lib/validation/activity';

export const POST = protectedRoute('quizzes:manage', async ({ req, auth }) => {
  const body = await parseJson(req, quizCreateSchema);
  const quiz = await createQuiz(auth.user, body);
  return json({ quiz }, { status: 201 });
});
