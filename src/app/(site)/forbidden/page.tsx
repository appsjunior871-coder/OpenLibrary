import { ButtonLink } from '@/components/ui';
import { getT } from '@/lib/i18n/server';

export default async function ForbiddenPage() {
  const { locale } = await getT();
  const english = locale === 'en';
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-red-600">403</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        {english ? 'Access denied' : 'Accès refusé'}
      </h1>
      <p className="mt-2 text-slate-600">
        {english
          ? 'You do not have permission to access this page.'
          : 'Vous n’avez pas l’autorisation d’accéder à cette page.'}
      </p>
      <div className="mt-6">
        <ButtonLink href="/dashboard" variant="secondary">
          {english ? 'Back to my space' : 'Retour à mon espace'}
        </ButtonLink>
      </div>
    </div>
  );
}
