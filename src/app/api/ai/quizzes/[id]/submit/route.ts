import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { submitQuiz } from '@/lib/services/learning';
import { quizSubmitSchema } from '@/lib/validation/activity';

export const POST = protectedRoute<{ id: string }>(
  'quizzes:manage',
  async ({ req, auth, params }) => {
    const body = await parseJson(req, quizSubmitSchema);
    const result = await submitQuiz(auth.user, params.id, body.answers);
    return json(result);
  }
);
