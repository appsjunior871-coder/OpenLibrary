import Link from 'next/link';
import { getT } from '@/lib/i18n/server';

export default async function NotFound() {
  const { locale } = await getT();
  const english = locale === 'en';
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        {english ? 'Page not found' : 'Page introuvable'}
      </h1>
      <p className="mt-2 text-slate-600">
        {english
          ? 'The document or page does not exist or is not accessible.'
          : 'Le document ou la page demandée n’existe pas ou n’est pas accessible.'}
      </p>
      <Link
        href="/"
        className="mt-6 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        {english ? 'Back to home' : 'Retour à l’accueil'}
      </Link>
    </main>
  );
}
