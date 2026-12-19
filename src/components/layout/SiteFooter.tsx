import { getCurrentUser } from '@/lib/auth/session';
import { getT } from '@/lib/i18n/server';
import Link from 'next/link';
import { Logo } from './Logo';
import { WovenBand } from './WovenBand';

export async function SiteFooter() {
  const [{ t }, user] = await Promise.all([getT(), getCurrentUser()]);
  return (
    <footer className="relative mt-16 bg-indigo-deep">
      <WovenBand className="absolute inset-x-0 top-0" />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <Logo withTagline tone="dark" />
          <p className="mt-3 max-w-sm text-sm text-cream-50/70">{t.common.disclaimer}</p>
        </div>
        <nav aria-label="Pied de page" className="text-sm">
          <p className="font-semibold text-gold-300">{t.nav.catalog}</p>
          <ul className="mt-2 space-y-1 text-cream-50/75">
            <li>
              <Link href="/catalog" className="hover:text-gold-300">
                {t.catalog.title}
              </Link>
            </li>
            {user ? (
              <li>
                <Link href="/dashboard" className="hover:text-gold-300">
                  {t.nav.dashboard}
                </Link>
              </li>
            ) : (
              <>
                <li>
                  <Link href="/register" className="hover:text-gold-300">
                    {t.nav.register}
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-gold-300">
                    {t.nav.login}
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
        <div className="text-sm text-cream-50/75">
          <p className="font-semibold text-gold-300">{t.home.limitsTitle}</p>
          <p className="mt-2">{t.home.limitsBody}</p>
        </div>
      </div>
      <div className="border-t border-cream-50/10 py-4 text-center text-xs text-cream-50/55">
        © {new Date().getFullYear()} OpenLibrary
      </div>
    </footer>
  );
}
