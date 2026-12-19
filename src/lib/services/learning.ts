import { and, desc, eq, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { SessionUser } from '../auth/session';
import { getDb } from '../db/client';
import {
  aiConversations,
  aiMessages,
  documentAnnotations,
  flashcards,
  quizAttempts,
  quizzes,
  usageEvents,
} from '../db/schema';
import { getEnv } from '../env';
import { Errors } from '../http/errors';
import { getAiProvider } from '../providers/ai';
import { checkDistributedRateLimit } from '../rate-limit';
import { canAccessFile, getDocumentById, getPageTexts } from './documents';

// ---------------------------------------------------------------------------
// Private document annotations
// ---------------------------------------------------------------------------
export async function listAnnotations(user: SessionUser, documentId: string) {
  const doc = await getDocumentById(documentId);
  if (!doc || !canAccessFile(user, doc)) throw Errors.forbidden();
  const db = await getDb();
  return db
    .select()
    .from(documentAnnotations)
    .where(
      and(eq(documentAnnotations.userId, user.id), eq(documentAnnotations.documentId, documentId))
    )
    .orderBy(documentAnnotations.pageNumber, desc(documentAnnotations.createdAt));
}

export async function createAnnotation(
  user: SessionUser,
  input: {
    documentId: string;
    pageNumber: number;
    selectedText?: string;
    note: string;
    color: 'yellow' | 'blue' | 'green' | 'pink';
    quoteStart?: number | null;
    quoteEnd?: number | null;
  }
) {
  const doc = await getDocumentById(input.documentId);
  if (!doc || !canAccessFile(user, doc)) throw Errors.forbidden();
  if (input.pageNumber > doc.pageCount) {
    throw Errors.badRequest('La page demandée est hors du document.');
  }
  if (
    input.quoteStart !== undefined &&
    input.quoteEnd !== undefined &&
    input.quoteStart !== null &&
    input.quoteEnd !== null &&
    input.quoteEnd < input.quoteStart
  ) {
    throw Errors.badRequest('La sélection est invalide.');
  }
  const db = await getDb();
  const [created] = await db
    .insert(documentAnnotations)
    .values({
      userId: user.id,
      documentId: doc.id,
      pageNumber: input.pageNumber,
      selectedText: input.selectedText ?? '',
      note: input.note,
      color: input.color,
      quoteStart: input.quoteStart ?? null,
      quoteEnd: input.quoteEnd ?? null,
    })
    .returning();
  return created;
}

export async function updateAnnotation(
  user: SessionUser,
  annotationId: string,
  patch: { note?: string; color?: 'yellow' | 'blue' | 'green' | 'pink'; selectedText?: string }
) {
  const db = await getDb();
  const [updated] = await db
    .update(documentAnnotations)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(documentAnnotations.id, annotationId), eq(documentAnnotations.userId, user.id)))
    .returning();
  if (!updated) throw Errors.notFound('Annotation introuvable.');
  return updated;
}

export async function deleteAnnotation(user: SessionUser, annotationId: string) {
  const db = await getDb();
  const [deleted] = await db
    .delete(documentAnnotations)
    .where(and(eq(documentAnnotations.id, annotationId), eq(documentAnnotations.userId, user.id)))
    .returning({ id: documentAnnotations.id });
  if (!deleted) throw Errors.notFound('Annotation introuvable.');
  return deleted;
}

// ---------------------------------------------------------------------------
// Grounded document assistant
// ---------------------------------------------------------------------------
function extractExplicitSourcePages(answer: string, candidates: number[]) {
  const candidatesSet = new Set(candidates);
  const matches = answer.matchAll(
    /(?:pages?|p\.?)\s*(?:sources?\s*[:：]?\s*)?(\d+(?:\s*(?:[-,]\s*\d+)*)+)/gi
  );
  const result = new Set<number>();
  for (const match of matches) {
    const numbers = match[1].match(/\d+/g) ?? [];
    for (const value of numbers) {
      const page = Number(value);
      if (candidatesSet.has(page)) result.add(page);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export async function askDocument(
  user: SessionUser,
  input: { documentId: string; conversationId?: string; question: string; language: string }
) {
  const doc = await getDocumentById(input.documentId);
  if (!doc || !canAccessFile(user, doc)) throw Errors.forbidden();

  const env = getEnv();
  const limit = await checkDistributedRateLimit(
    `ai:${user.id}`,
    env.RATE_LIMIT_SUMMARIES_PER_HOUR,
    60 * 60 * 1000
  );
  if (!limit.allowed) {
    throw Errors.rateLimited(
      'Vous avez atteint votre quota horaire pour l’assistant documentaire.',
      limit.retryAfterSeconds
    );
  }

  const provider = getAiProvider();
  if (!provider) {
    throw Errors.notConfigured("Le fournisseur IA n'est pas configuré sur cette plateforme.");
  }

  const pages = Array.from({ length: doc.pageCount }, (_, i) => i + 1).slice(0, 30);
  const pageTexts = await getPageTexts(doc, pages);
  const excerpts: string[] = [];
  const referencedPages: number[] = [];
  let charBudget = env.SUMMARY_MAX_INPUT_CHARS;
  for (const pageNumber of pages) {
    const text = pageTexts.get(pageNumber)?.trim();
    if (!text) continue;
    const excerpt = `[Page ${pageNumber}] ${text}`;
    if (charBudget - excerpt.length < 0) break;
    charBudget -= excerpt.length;
    excerpts.push(excerpt);
    referencedPages.push(pageNumber);
  }

  if (excerpts.length === 0) throw Errors.noText('Aucun texte exploitable n’est disponible.');

  const prompt =
    `Question de l’utilisateur : ${input.question}\n\n` +
    'Réponds uniquement à partir des extraits ci-dessous. ' +
    'Si l’information n’est pas présente, dis clairement que le document ne permet pas de conclure. ' +
    'Ne cite aucune information inventée. Termine par une ligne "Pages sources : ..." listant les numéros de pages utiles.\n\n' +
    excerpts.join('\n\n');

  let answer: string;
  try {
    const result = await provider.summarize({
      text: prompt,
      language: input.language,
      documentTitle: doc.title,
      pageRange: { start: referencedPages[0] ?? 1, end: referencedPages.at(-1) ?? 1 },
    });
    answer = result.summary.trim();
  } catch {
    throw Errors.providerError(
      'L’assistant documentaire n’a pas pu répondre. Réessayez dans quelques instants.'
    );
  }

  const db = await getDb();
  let conversationId = input.conversationId;
  if (conversationId) {
    const [owned] = await db
      .select({ id: aiConversations.id })
      .from(aiConversations)
      .where(
        and(
          eq(aiConversations.id, conversationId),
          eq(aiConversations.userId, user.id),
          eq(aiConversations.documentId, doc.id)
        )
      )
      .limit(1);
    if (!owned) throw Errors.notFound('Conversation introuvable.');
  } else {
    const [created] = await db
      .insert(aiConversations)
      .values({
        userId: user.id,
        documentId: doc.id,
        title: input.question.slice(0, 100),
      })
      .returning({ id: aiConversations.id });
    conversationId = created.id;
  }

  await db.insert(aiMessages).values([
    {
      conversationId,
      role: 'user',
      content: input.question,
      pageReferences: [],
    },
    {
      conversationId,
      role: 'assistant',
      content: answer,
      pageReferences: extractExplicitSourcePages(answer, referencedPages),
    },
  ]);

  await db.insert(usageEvents).values({
    userId: user.id,
    documentId: doc.id,
    type: 'summary',
    status: 'provider_success',
    targetLanguage: input.language,
    charCount: prompt.length,
  });

  return {
    conversationId,
    answer,
    pageReferences: extractExplicitSourcePages(answer, referencedPages),
  };
}

export async function listConversations(user: SessionUser, documentId?: string) {
  const db = await getDb();
  const conditions = [eq(aiConversations.userId, user.id)];
  if (documentId) conditions.push(eq(aiConversations.documentId, documentId));
  return db
    .select()
    .from(aiConversations)
    .where(and(...conditions))
    .orderBy(desc(aiConversations.updatedAt));
}

export async function getConversation(user: SessionUser, conversationId: string) {
  const db = await getDb();
  const [conversation] = await db
    .select()
    .from(aiConversations)
    .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, user.id)))
    .limit(1);
  if (!conversation) throw Errors.notFound('Conversation introuvable.');
  const messages = await db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversation.id))
    .orderBy(aiMessages.createdAt);
  return { conversation, messages };
}

export async function deleteConversation(user: SessionUser, conversationId: string) {
  const db = await getDb();
  const [deleted] = await db
    .delete(aiConversations)
    .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, user.id)))
    .returning({ id: aiConversations.id });
  if (!deleted) throw Errors.notFound('Conversation introuvable.');
  return deleted;
}

// ---------------------------------------------------------------------------
// Flashcards
// ---------------------------------------------------------------------------
export async function listFlashcards(user: SessionUser, documentId?: string) {
  const db = await getDb();
  const conditions = [eq(flashcards.userId, user.id)];
  if (documentId) conditions.push(eq(flashcards.documentId, documentId));
  return db
    .select()
    .from(flashcards)
    .where(and(...conditions))
    .orderBy(flashcards.dueAt, desc(flashcards.createdAt));
}

export async function createFlashcard(
  user: SessionUser,
  input: { documentId?: string | null; subject?: string; question: string; answer: string }
) {
  if (input.documentId) {
    const doc = await getDocumentById(input.documentId);
    if (!doc || !canAccessFile(user, doc)) throw Errors.forbidden();
  }
  const db = await getDb();
  const [created] = await db
    .insert(flashcards)
    .values({
      userId: user.id,
      documentId: input.documentId ?? null,
      subject: input.subject ?? '',
      question: input.question,
      answer: input.answer,
    })
    .returning();
  return created;
}

export async function reviewFlashcard(user: SessionUser, flashcardId: string, quality: number) {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) {
    throw Errors.badRequest('La qualité de révision doit être comprise entre 0 et 5.');
  }
  const db = await getDb();
  const [card] = await db
    .select()
    .from(flashcards)
    .where(and(eq(flashcards.id, flashcardId), eq(flashcards.userId, user.id)))
    .limit(1);
  if (!card) throw Errors.notFound('Carte introuvable.');

  let easeFactor = card.easeFactor;
  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const repetitions = quality < 3 ? 0 : card.repetitions + 1;
  let intervalDays = 1;
  if (repetitions === 1) intervalDays = 1;
  else if (repetitions === 2) intervalDays = 6;
  else intervalDays = Math.max(1, Math.round(card.intervalDays * easeFactor));

  const [updated] = await db
    .update(flashcards)
    .set({
      easeFactor,
      repetitions,
      intervalDays,
      dueAt: new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000),
      lastReviewedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(flashcards.id, card.id))
    .returning();
  return updated;
}

export async function deleteFlashcard(user: SessionUser, flashcardId: string) {
  const db = await getDb();
  const [deleted] = await db
    .delete(flashcards)
    .where(and(eq(flashcards.id, flashcardId), eq(flashcards.userId, user.id)))
    .returning({ id: flashcards.id });
  if (!deleted) throw Errors.notFound('Carte introuvable.');
  return deleted;
}

// ---------------------------------------------------------------------------
// Quizzes
// ---------------------------------------------------------------------------
export async function createQuiz(
  user: SessionUser,
  input: {
    documentId: string;
    title?: string;
    startPage?: number;
    endPage?: number;
    count: number;
    language: string;
  }
) {
  const doc = await getDocumentById(input.documentId);
  if (!doc || !canAccessFile(user, doc)) throw Errors.forbidden();
  const start = Math.max(1, input.startPage ?? 1);
  const end = Math.min(doc.pageCount, input.endPage ?? doc.pageCount);
  if (end < start) throw Errors.badRequest('La plage de pages est invalide.');

  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i).slice(0, 30);
  const texts = await getPageTexts(doc, pages);
  const source = pages
    .map(page => {
      const text = texts.get(page)?.trim();
      return text ? `[Page ${page}] ${text}` : '';
    })
    .filter(Boolean)
    .join('\n\n')
    .slice(0, getEnv().SUMMARY_MAX_INPUT_CHARS);
  if (!source.trim()) throw Errors.noText('Aucun texte exploitable n’est disponible.');

  const provider = getAiProvider();
  if (!provider) {
    throw Errors.notConfigured("Le fournisseur IA n'est pas configuré sur cette plateforme.");
  }

  const prompt =
    `Crée exactement ${input.count} questions de compréhension en langue ${input.language}. ` +
    'Utilise uniquement le texte fourni. Retourne strictement un tableau JSON valide avec des objets ' +
    '{"question":"...","type":"mcq","choices":["..."],"answer":"...","explanation":"...","pageReferences":[1]} ' +
    'type peut être mcq, true_false ou open. Ne produis aucun commentaire hors du JSON.\n\n' +
    source;

  let raw: string;
  try {
    const result = await provider.summarize({
      text: prompt,
      language: input.language,
      documentTitle: doc.title,
      pageRange: { start, end },
    });
    raw = result.summary.trim();
  } catch {
    throw Errors.providerError('Le questionnaire n’a pas pu être généré.');
  }

  const quizItemSchema = z.object({
    question: z.string().trim().min(3).max(2000),
    type: z.enum(['mcq', 'true_false', 'open']),
    choices: z.array(z.string().trim().min(1).max(500)).min(2).max(10).optional(),
    answer: z.string().trim().min(1).max(500),
    explanation: z.string().trim().min(3).max(2000),
    pageReferences: z.array(z.number().int().min(start).max(end)).max(30).default([]),
  });
  let items: z.infer<typeof quizItemSchema>[];
  try {
    const parsed = z.array(quizItemSchema).min(1).max(20).safeParse(JSON.parse(raw));
    if (!parsed.success) throw new Error();
    if (parsed.data.length !== input.count) {
      throw Errors.providerError(
        `Le fournisseur IA a renvoyé ${parsed.data.length} questions au lieu de ${input.count}.`
      );
    }
    items = parsed.data;
  } catch {
    throw Errors.providerError('Le fournisseur IA a renvoyé un questionnaire illisible.');
  }

  if (items.length === 0) throw Errors.providerError('Le questionnaire généré est vide.');

  const db = await getDb();
  const [quiz] = await db
    .insert(quizzes)
    .values({
      userId: user.id,
      documentId: doc.id,
      title: input.title ?? `Quiz — ${doc.title}`,
      items,
    })
    .returning();
  return quiz;
}

export async function listQuizzes(user: SessionUser, documentId?: string) {
  const db = await getDb();
  const conditions = [eq(quizzes.userId, user.id)];
  if (documentId) conditions.push(eq(quizzes.documentId, documentId));
  return db
    .select()
    .from(quizzes)
    .where(and(...conditions))
    .orderBy(desc(quizzes.updatedAt));
}

export async function submitQuiz(user: SessionUser, quizId: string, answers: string[]) {
  const db = await getDb();
  const [quiz] = await db
    .select()
    .from(quizzes)
    .where(and(eq(quizzes.id, quizId), eq(quizzes.userId, user.id)))
    .limit(1);
  if (!quiz) throw Errors.notFound('Quiz introuvable.');
  if (answers.length !== quiz.items.length) {
    throw Errors.badRequest('Le nombre de réponses ne correspond pas au questionnaire.');
  }

  let score = 0;
  quiz.items.forEach((item, index) => {
    if (item.type === 'open') return;
    if (answers[index]?.trim().toLowerCase() === item.answer.trim().toLowerCase()) score++;
  });
  const maxScore = quiz.items.filter(item => item.type !== 'open').length;
  const [attempt] = await db
    .insert(quizAttempts)
    .values({
      quizId: quiz.id,
      userId: user.id,
      answers,
      score,
      maxScore,
    })
    .returning();
  return { attempt, items: quiz.items };
}

export async function getLearningSummary(user: SessionUser) {
  const db = await getDb();
  const now = new Date();
  const [
    [annotationCount],
    [flashcardCount],
    [dueFlashcardCount],
    [quizAttemptCount],
    [quizScore],
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(documentAnnotations)
      .where(eq(documentAnnotations.userId, user.id)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(flashcards)
      .where(eq(flashcards.userId, user.id)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(flashcards)
      .where(and(eq(flashcards.userId, user.id), lte(flashcards.dueAt, now))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, user.id)),
    db
      .select({
        score: sql<number>`coalesce(sum(${quizAttempts.score}), 0)::int`,
        maxScore: sql<number>`coalesce(sum(${quizAttempts.maxScore}), 0)::int`,
      })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, user.id)),
  ]);
  return {
    annotations: annotationCount.count,
    flashcards: flashcardCount.count,
    dueFlashcards: dueFlashcardCount.count,
    quizAttempts: quizAttemptCount.count,
    quizScore: quizScore.score,
    quizMaxScore: quizScore.maxScore,
  };
}
