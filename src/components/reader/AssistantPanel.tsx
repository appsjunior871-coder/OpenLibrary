'use client';

import { Alert, Button, Spinner, Textarea } from '@/components/ui';
import { Send, X } from 'lucide-react';
import { useState } from 'react';
import type { ReaderDictionary } from './types';

type Message = {
  role: 'user' | 'assistant';
  content: string;
  pageReferences?: number[];
};

export function AssistantPanel({
  documentId,
  language,
  onClose,
  t,
}: {
  documentId: string;
  language: string;
  onClose: () => void;
  t: ReaderDictionary;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!question.trim()) return;
    const currentQuestion = question.trim();
    setQuestion('');
    setPending(true);
    setError(null);
    setMessages(items => [...items, { role: 'user', content: currentQuestion }]);
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          documentId,
          conversationId,
          question: currentQuestion,
          language,
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(data?.error?.message ?? t.common.error);
      }
      const data = (await response.json()) as {
        conversationId: string;
        answer: string;
        pageReferences: number[];
      };
      setConversationId(data.conversationId);
      setMessages(items => [
        ...items,
        {
          role: 'assistant',
          content: data.answer,
          pageReferences: data.pageReferences,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label={t.reader.aiAssistantTitle} className="flex h-full flex-col bg-white">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
        <p className="text-sm font-semibold text-slate-900">{t.reader.aiAssistantTitle}</p>
        <button
          type="button"
          onClick={onClose}
          title={t.reader.closePanel}
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{t.reader.closePanel}</span>
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            {t.reader.aiEmpty}
          </p>
        )}
        <div className="space-y-3" aria-live="polite">
          {messages.map((message, index) => (
            <article
              key={`${message.role}-${index}`}
              className={
                message.role === 'user'
                  ? 'ml-8 rounded-lg bg-brand-600 px-3 py-2 text-sm text-white'
                  : 'mr-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800'
              }
            >
              <p className="whitespace-pre-wrap">{message.content}</p>
              {message.role === 'assistant' && message.pageReferences?.length ? (
                <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-500">
                  {t.reader.aiSources} : {message.pageReferences.join(', ')}
                </p>
              ) : null}
            </article>
          ))}
        </div>
        {pending && <Spinner className="mt-3" label={t.reader.translating} />}
        {error && (
          <Alert tone="danger" className="mt-3">
            {error}
          </Alert>
        )}
      </div>
      <form
        className="border-t border-slate-200 p-3"
        onSubmit={event => {
          event.preventDefault();
          void send();
        }}
      >
        <label htmlFor="ai-question" className="sr-only">
          {t.reader.aiQuestionPlaceholder}
        </label>
        <div className="flex gap-2">
          <Textarea
            id="ai-question"
            rows={2}
            value={question}
            onChange={event => setQuestion(event.target.value)}
            placeholder={t.reader.aiQuestionPlaceholder}
            className="min-h-16"
          />
          <Button type="submit" size="sm" disabled={!question.trim() || pending}>
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">{t.reader.aiSend}</span>
          </Button>
        </div>
      </form>
    </section>
  );
}
