'use client';

import { Button } from '@/components/ui';
import { Images } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Missing = { id: string; title: string };
type State = {
  phase: 'idle' | 'running' | 'done';
  done: number;
  total: number;
  failed: number;
  message?: string;
};

/**
 * Rattrapage des couvertures manquantes.
 *
 * Les documents déposés avant l'arrivée des vignettes n'en ont pas, et le
 * serveur ne sait pas en fabriquer. Ce bouton les traite un par un dans le
 * navigateur : il télécharge le PDF, rend sa première page, envoie le JPEG.
 * Séquentiel à dessein — un PDF de 150 pages tient en mémoire, dix non.
 */
export function CoverBackfill() {
  const router = useRouter();
  const [state, setState] = useState<State>({ phase: 'idle', done: 0, total: 0, failed: 0 });

  async function run() {
    setState({ phase: 'running', done: 0, total: 0, failed: 0 });
    let list: Missing[] = [];
    try {
      const res = await fetch('/api/admin/documents/covers');
      if (!res.ok) throw new Error();
      list = (await res.json()).documents ?? [];
    } catch {
      setState({
        phase: 'done',
        done: 0,
        total: 0,
        failed: 0,
        message: 'Liste des documents indisponible.',
      });
      return;
    }
    if (list.length === 0) {
      setState({
        phase: 'done',
        done: 0,
        total: 0,
        failed: 0,
        message: 'Toutes les couvertures sont déjà en place.',
      });
      return;
    }

    const { uploadCover } = await import('@/lib/pdf/cover-client');
    let done = 0;
    let failed = 0;
    for (const doc of list) {
      const ok = await uploadCover(doc.id, `/api/documents/${doc.id}/file`);
      if (ok) done++;
      else failed++;
      setState({ phase: 'running', done, failed, total: list.length });
    }
    setState({ phase: 'done', done, failed, total: list.length });
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="secondary" onClick={run} disabled={state.phase === 'running'}>
        <Images className="h-4 w-4" aria-hidden="true" />
        {state.phase === 'running' ? 'Génération en cours…' : 'Générer les couvertures manquantes'}
      </Button>
      <p className="text-sm text-slate-600" role="status" aria-live="polite">
        {state.phase === 'running' && `${state.done + state.failed} / ${state.total}`}
        {state.phase === 'done' &&
          (state.message ??
            `${state.done} couverture${state.done > 1 ? 's' : ''} générée${state.done > 1 ? 's' : ''}${state.failed ? `, ${state.failed} en échec` : ''}.`)}
      </p>
    </div>
  );
}
