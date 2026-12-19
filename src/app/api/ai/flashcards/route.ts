import { json, parseJson, protectedRoute } from '@/lib/http/api';
import { createFlashcard, listFlashcards } from '@/lib/services/learning';
import { flashcardSchema } from '@/lib/validation/activity';

export const GET = protectedRoute('flashcards:manage', async ({ req, auth }) => {
  const documentId = req.nextUrl.searchParams.get('documentId') ?? undefined;
  return json({ items: await listFlashcards(auth.user, documentId) });
});

export const POST = protectedRoute('flashcards:manage', async ({ req, auth }) => {
  const body = await parseJson(req, flashcardSchema);
  const flashcard = await createFlashcard(auth.user, body);
  return json({ flashcard }, { status: 201 });
});
