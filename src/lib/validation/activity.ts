import { z } from 'zod';
import { REPORT_STATUSES } from '../db/schema';

export const documentRequestSchema = z.object({
  title: z.string().trim().min(2).max(250),
  author: z.string().trim().max(200).optional().nullable(),
  domain: z.string().trim().max(80).optional().nullable(),
  description: z
    .string()
    .trim()
    .min(10, 'Décrivez votre demande en au moins 10 caractères.')
    .max(3000),
});

export const resolveRequestSchema = z.object({
  status: z.enum(['accepted', 'refused']),
  response: z.string().trim().min(2, 'Une justification est requise.').max(3000),
});

export const translationReportSchema = z.object({
  documentId: z.string().uuid(),
  pageNumber: z.number().int().min(1),
  segmentIndex: z.number().int().min(0).nullable().optional(),
  targetLanguage: z.string().min(2).max(8),
  description: z.string().trim().min(5).max(3000),
});

export const updateReportSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  response: z.string().trim().max(3000).optional(),
});

export const translateSchema = z.object({
  documentId: z.string().uuid(),
  pageNumber: z.number().int().min(1),
  targetLanguage: z.string().min(2).max(8),
});

export const summarySchema = z.object({
  documentId: z.string().uuid(),
  startPage: z.number().int().min(1),
  endPage: z.number().int().min(1),
  language: z.string().min(2).max(8),
});

export const annotationCreateSchema = z.object({
  documentId: z.string().uuid(),
  pageNumber: z.number().int().min(1),
  selectedText: z.string().trim().max(5000).optional().default(''),
  note: z.string().trim().min(1).max(5000),
  color: z.enum(['yellow', 'blue', 'green', 'pink']).default('yellow'),
  quoteStart: z.number().int().min(0).nullable().optional(),
  quoteEnd: z.number().int().min(0).nullable().optional(),
});

export const annotationUpdateSchema = z.object({
  note: z.string().trim().min(1).max(5000).optional(),
  color: z.enum(['yellow', 'blue', 'green', 'pink']).optional(),
  selectedText: z.string().trim().max(5000).optional(),
});

export const aiChatSchema = z.object({
  documentId: z.string().uuid(),
  conversationId: z.string().uuid().optional(),
  question: z.string().trim().min(3).max(2000),
  language: z.string().trim().min(2).max(8).default('fr'),
});

export const flashcardSchema = z.object({
  documentId: z.string().uuid().optional().nullable(),
  subject: z.string().trim().max(80).optional().default(''),
  question: z.string().trim().min(3).max(2000),
  answer: z.string().trim().min(1).max(5000),
});

export const quizCreateSchema = z.object({
  documentId: z.string().uuid(),
  title: z.string().trim().min(2).max(200).optional(),
  startPage: z.number().int().min(1).optional(),
  endPage: z.number().int().min(1).optional(),
  count: z.number().int().min(1).max(20).default(5),
  language: z.string().trim().min(2).max(8).default('fr'),
});

export const flashcardReviewSchema = z.object({
  quality: z.number().int().min(0).max(5),
});

export const quizSubmitSchema = z.object({
  answers: z.array(z.string().max(5000)).min(1).max(20),
});
