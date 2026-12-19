import { json, protectedRoute } from '@/lib/http/api';
import { deleteFlashcard } from '@/lib/services/learning';

export const DELETE = protectedRoute<{ id: string }>(
  'flashcards:manage',
  async ({ auth, params }) => {
    const deleted = await deleteFlashcard(auth.user, params.id);
    return json({ flashcard: deleted });
  }
);
