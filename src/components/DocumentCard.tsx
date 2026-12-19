import { Badge, Card } from '@/components/ui';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { BookOpen, Lock } from 'lucide-react';
import Link from 'next/link';

export type DocumentCardData = {
  id: string;
  title: string;
  subtitle?: string | null;
  author: string;
  domain: string;
  level: string;
  sourceLanguage: string;
  sourceLanguageName?: string | null;
  license: string;
  pageCount: number;
  hasCover?: boolean;
  canOpen?: boolean;
  isFavorite?: boolean;
};

/**
 * Palette de repli. Un document sans vignette reçoit une tuile colorée plutôt
 * qu'un vide : le catalogue garde son rythme visuel, et deux documents d'un
 * même domaine se ressemblent, ce qui aide à les repérer.
 */
const FALLBACK_TONES = [
  'bg-amber-100 text-amber-900',
  'bg-sky-100 text-sky-900',
  'bg-emerald-100 text-emerald-900',
  'bg-violet-100 text-violet-900',
  'bg-rose-100 text-rose-900',
  'bg-slate-200 text-slate-800',
];

function toneFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return FALLBACK_TONES[h % FALLBACK_TONES.length];
}

function initialsOf(title: string) {
  return title
    .split(/\s+/)
    .filter(w => w.length > 2)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

function Cover({ doc }: { doc: DocumentCardData }) {
  const shell = 'h-[112px] w-[80px] shrink-0 overflow-hidden rounded-md border border-slate-200';
  if (doc.hasCover) {
    return (
      // Image native plutôt que next/image : la source est une route d'API
      // protégée, et l'optimiseur n'apporterait rien sur une vignette déjà
      // rendue à la bonne taille par le navigateur qui l'a produite.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/documents/${doc.id}/cover`}
        alt=""
        loading="lazy"
        className={`${shell} bg-slate-100 object-cover`}
      />
    );
  }
  return (
    <div
      className={`${shell} ${toneFor(doc.domain + doc.title)} flex items-center justify-center`}
      aria-hidden="true"
    >
      <span className="text-lg font-semibold tracking-wide">{initialsOf(doc.title) || '?'}</span>
    </div>
  );
}

export function DocumentCard({
  doc,
  t,
  loggedIn,
}: {
  doc: DocumentCardData;
  t: Dictionary;
  loggedIn: boolean;
}) {
  const levelLabel = t.levels[doc.level as keyof typeof t.levels] ?? doc.level;
  return (
    <Card className="ol-card-reveal ol-card-3d group flex h-full flex-col p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand-300 motion-reduce:transform-none">
      <div className="flex items-start gap-4">
        <Cover doc={doc} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <Badge tone="brand">{doc.domain}</Badge>
            <span className="shrink-0 text-xs text-slate-500">
              {doc.pageCount} {t.common.pages}
            </span>
          </div>
          <h3 className="mt-2 line-clamp-2 text-base font-semibold text-slate-900">
            <Link href={`/documents/${doc.id}`} className="hover:text-brand-700">
              {doc.title}
            </Link>
          </h3>
          {doc.subtitle && (
            <p className="mt-0.5 line-clamp-1 text-sm text-slate-600">{doc.subtitle}</p>
          )}
          <p className="mt-1 line-clamp-1 text-sm text-slate-600">{doc.author}</p>
        </div>
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <div>
          <dt className="sr-only">{t.common.sourceLanguage}</dt>
          <dd>
            {t.common.sourceLanguage} :{' '}
            <span className="font-medium text-slate-700">
              {doc.sourceLanguageName ?? doc.sourceLanguage.toUpperCase()}
            </span>
          </dd>
        </div>
        <div>
          <dt className="sr-only">{t.common.level}</dt>
          <dd>{levelLabel}</dd>
        </div>
        <div>
          <dt className="sr-only">{t.common.license}</dt>
          <dd>{doc.license}</dd>
        </div>
      </dl>
      <div className="mt-auto flex items-center justify-between pt-4">
        {loggedIn ? (
          <Link
            href={`/read/${doc.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-800"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {t.common.open}
          </Link>
        ) : (
          <span
            className="inline-flex items-center gap-1.5 text-xs text-slate-500"
            title={t.catalog.loginToOpen}
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {t.common.accessStudents}
          </span>
        )}
        <Link href={`/documents/${doc.id}`} className="text-sm text-slate-600 hover:text-slate-900">
          {t.catalog.details} →
        </Link>
      </div>
    </Card>
  );
}
