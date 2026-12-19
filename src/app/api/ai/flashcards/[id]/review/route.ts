import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { reviewFlashcard } from '@/lib/services/learning';
import { flashcardReviewSchema } from '@/lib/validation/activity';

export const POST = protectedRoute<{ id: string }>(
  'flashcards:manage',
  async ({ req, auth, params }) => {
    const body = await parseJson(req, flashcardReviewSchema);
    const flashcard = await reviewFlashcard(auth.user, params.id, body.quality);
    return json({ flashcard });
  }
);
