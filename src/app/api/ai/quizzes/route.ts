import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { createQuiz, listQuizzes } from '@/lib/services/learning';
import { quizCreateSchema } from '@/lib/validation/activity';

export const GET = protectedRoute('quizzes:manage', async ({ req, auth }) => {
  const documentId = req.nextUrl.searchParams.get('documentId') ?? undefined;
  return json({ items: await listQuizzes(auth.user, documentId) });
});

export const POST = protectedRoute('quizzes:manage', async ({ req, auth }) => {
  const body = await parseJson(req, quizCreateSchema);
  const quiz = await createQuiz(auth.user, body);
  return json({ quiz }, { status: 201 });
});
