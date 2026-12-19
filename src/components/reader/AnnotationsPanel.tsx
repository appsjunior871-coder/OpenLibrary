'use client';

import { Alert, Button, Textarea } from '@/components/ui';
import { Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ReaderDictionary } from './types';

type Annotation = {
  id: string;
  pageNumber: number;
  selectedText: string;
  note: string;
  color: string;
};

export function AnnotationsPanel({
  documentId,
  pageNumber,
  onClose,
  t,
}: {
  documentId: string;
  pageNumber: number;
  onClose: () => void;
  t: ReaderDictionary;
}) {
  const [items, setItems] = useState<Annotation[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/annotations?documentId=${documentId}`);
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { items: Annotation[] };
      setItems(data.items.filter(item => item.pageNumber === pageNumber));
    } catch {
      setError(t.common.error);
    } finally {
      setLoading(false);
    }
  }, [documentId, pageNumber, t.common.error]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!note.trim()) return;
    setError(null);
    const response = await fetch('/api/annotations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        documentId,
        pageNumber,
        selectedText: '',
        note,
        color: 'yellow',
      }),
    });
    if (!response.ok) {
      setError(t.common.error);
      return;
    }
    setNote('');
    await load();
  }

  async function remove(annotationId: string) {
    const response = await fetch(`/api/annotations/${annotationId}`, { method: 'DELETE' });
    if (!response.ok) {
      setError(t.common.error);
      return;
    }
    await load();
  }

  return (
    <section aria-label={t.reader.annotationsTitle} className="flex h-full flex-col bg-white">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
        <p className="text-sm font-semibold text-slate-900">
          {t.reader.annotationsTitle} · {t.common.page} {pageNumber}
        </p>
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
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="space-y-2">
          <label htmlFor="annotation-note" className="sr-only">
            {t.reader.annotationsPlaceholder}
          </label>
          <Textarea
            id="annotation-note"
            rows={4}
            value={note}
            onChange={event => setNote(event.target.value)}
            placeholder={t.reader.annotationsPlaceholder}
          />
          <Button type="button" size="sm" onClick={save} disabled={!note.trim()}>
            {t.reader.annotationsSave}
          </Button>
        </div>

        <div className="mt-5">
          {loading ? (
            <p className="text-sm text-slate-500">{t.common.loading}</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-slate-500">{t.reader.annotationsEmpty}</p>
          ) : (
            <ul className="space-y-3">
              {items.map(item => (
                <li key={item.id} className="rounded-md border border-amber-200 bg-amber-50 p-3">
                  <p className="whitespace-pre-wrap text-sm text-slate-800">{item.note}</p>
                  <button
                    type="button"
                    onClick={() => void remove(item.id)}
                    className="mt-2 inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.reader.annotationsDelete}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
