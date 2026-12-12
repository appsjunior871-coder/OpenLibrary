import Link from "next/link";
import { Search, BookOpen, Languages, Sparkles, ShieldCheck, FileText } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { getCatalogFacets, listFeaturedDocuments } from "@/lib/services/documents";
import { listActiveTranslationLanguages } from "@/lib/services/languages";
import { Card, EmptyState } from "@/components/ui";
import { DocumentCard } from "@/components/DocumentCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ t }, user, featured, facets, languages] = await Promise.all([
    getT(),
    getCurrentUser(),
    listFeaturedDocuments(6),
    getCatalogFacets(),
    listActiveTranslationLanguages(),
  ]);
  const publishedCount = facets.domains.reduce((n, d) => n + d.count, 0);

  return (
    <div className="space-y-20">
      {/* Hero : panneau sombre pleine largeur, photographique si public/hero.jpg existe. */}
      <section className="relative -mx-4 overflow-hidden bg-indigo-night sm:-mx-6 sm:rounded-2xl lg:-mx-8">
        {/*
          La photo est facultative : deposez un fichier dans public/hero.jpg et
          elle apparait. En son absence, le fond sombre tient seul la page.
        */}
        <div aria-hidden="true" className="absolute inset-0 bg-[url('/hero.jpg')] bg-cover bg-center opacity-80" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-indigo-deep/80 via-indigo-night/65 to-indigo-deep/90" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-sm border border-gold-400/50 sm:inset-6" />

        {/*
          Bande tissee : rappel du kente, pose en lisiere haute du panneau.
          Les largeurs inegales evitent la regularite d'une frise imprimee.
        */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-2">
          <span className="flex-[1] bg-gold-400" />
          <span className="flex-[4] bg-indigo-deep" />
          <span className="flex-[1] bg-gold-600" />
          <span className="flex-[2] bg-indigo-deep" />
          <span className="flex-[1] bg-gold-400" />
          <span className="flex-[5] bg-indigo-deep" />
          <span className="flex-[1] bg-gold-600" />
          <span className="flex-[3] bg-indigo-deep" />
          <span className="flex-[1] bg-gold-400" />
        </div>

        <div className="relative flex min-h-[32rem] flex-col justify-between gap-10 px-8 py-14 sm:px-14 sm:py-16 lg:min-h-[36rem]">
          <p className="text-center text-xs uppercase tracking-[0.3em] text-gold-400">{t.app.tagline}</p>

          <div className="mx-auto w-full max-w-3xl text-center">
            <h1 className="font-display text-4xl font-normal leading-[1.1] text-cream-50 sm:text-5xl lg:text-6xl">{t.home.heroTitle}</h1>
            <p className="mx-auto mt-6 max-w-xl text-sm text-cream-50/80 sm:text-base">{t.home.heroBody}</p>

            <form action="/catalog" method="get" role="search" className="mx-auto mt-9 flex max-w-lg gap-2">
              <label htmlFor="home-search" className="sr-only">
                {t.common.search}
              </label>
              <input
                id="home-search"
                name="q"
                placeholder={t.common.searchPlaceholder}
                className="h-12 w-full rounded-md border border-gold-400/40 bg-indigo-deep/50 px-4 text-base text-cream-50 placeholder:text-cream-50/45 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/35"
              />
              <button
                type="submit"
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-md bg-gold-400 px-5 text-sm font-medium text-indigo-deep transition-colors hover:bg-gold-300"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t.common.search}</span>
              </button>
            </form>

            {!user && (
              <Link href="/register" className="mt-5 inline-block text-sm text-cream-50/85 underline-offset-4 hover:text-gold-300 hover:underline">
                {t.home.ctaRegister}
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6 text-sm text-cream-50/75">
            <dl className="flex flex-wrap gap-x-8 gap-y-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-cream-50/55">{t.home.statsDocuments}</dt>
                <dd className="font-display text-2xl text-gold-300">{publishedCount}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-cream-50/55">{t.home.statsLanguages}</dt>
                <dd className="font-display text-2xl text-gold-300">{languages.length}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-cream-50/55">{t.home.statsDomains}</dt>
                <dd className="font-display text-2xl text-gold-300">{facets.domains.length}</dd>
              </div>
            </dl>
            <Link href="/catalog" className="group inline-flex items-center gap-2 text-gold-300 underline-offset-4 hover:underline">
              {t.home.ctaCatalog}
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                &#8594;
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Le lecteur, maquette statique et honnete de la barre d'outils. */}
      <section className="hidden lg:block">
        {/* Reader illustration (static, honest mock-up of the toolbar) */}
        <div aria-hidden="true" className="hidden lg:block">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600">
              <span className="font-medium">Introduction to Algorithms</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2 py-1 text-white">
                <Languages className="h-3.5 w-3.5" /> {t.reader.translate}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-0 divide-x divide-slate-200">
              <div className="space-y-2 p-4">
                <p className="text-[10px] font-semibold uppercase text-slate-400">English · original</p>
                <div className="h-2 w-11/12 rounded bg-slate-200" />
                <div className="h-2 w-full rounded bg-slate-200" />
                <div className="h-2 w-10/12 rounded bg-slate-200" />
                <div className="h-2 w-full rounded bg-slate-200" />
                <div className="h-2 w-8/12 rounded bg-slate-200" />
              </div>
              <div className="space-y-2 p-4">
                <p className="text-[10px] font-semibold uppercase text-brand-600">Français · traduction</p>
                <div className="h-2 w-10/12 rounded bg-brand-100" />
                <div className="h-2 w-full rounded bg-brand-100" />
                <div className="h-2 w-11/12 rounded bg-brand-100" />
                <div className="h-2 w-full rounded bg-brand-100" />
                <div className="h-2 w-7/12 rounded bg-brand-100" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-title">
        <h2 id="how-title" className="text-2xl font-bold text-slate-900">
          {t.home.howTitle}
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Search, title: t.home.step1Title, body: t.home.step1Body },
            { icon: BookOpen, title: t.home.step2Title, body: t.home.step2Body },
            { icon: Languages, title: t.home.step3Title, body: t.home.step3Body },
            { icon: Sparkles, title: t.home.step4Title, body: t.home.step4Body },
          ].map((s) => (
            <li key={s.title}>
              <Card className="h-full p-5">
                <s.icon className="h-6 w-6 text-brand-600" aria-hidden="true" />
                <h3 className="mt-3 font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{s.body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {/* Domains */}
      <section aria-labelledby="domains-title">
        <div className="flex items-end justify-between">
          <h2 id="domains-title" className="text-2xl font-bold text-slate-900">
            {t.home.domainsTitle}
          </h2>
          <Link href="/catalog" className="text-sm font-medium text-brand-700 hover:text-brand-800">
            {t.common.seeAll} →
          </Link>
        </div>
        {facets.domains.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">{t.home.featuredEmpty}</p>
        ) : (
          <ul className="mt-6 flex flex-wrap gap-2">
            {facets.domains.map((d) => (
              <li key={d.value}>
                <Link
                  href={`/catalog?domain=${encodeURIComponent(d.value)}`}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-800 hover:border-brand-400 hover:text-brand-800"
                >
                  {d.value}
                  <span className="rounded-full bg-slate-100 px-2 text-xs text-slate-600">{d.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Featured */}
      <section aria-labelledby="featured-title">
        <h2 id="featured-title" className="text-2xl font-bold text-slate-900">
          {t.home.featuredTitle}
        </h2>
        {featured.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={t.home.featuredEmpty} />
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((d) => (
              <li key={d.id}>
                <DocumentCard doc={d} t={t} loggedIn={Boolean(user)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Benefits + limits */}
      <section aria-labelledby="benefits-title" className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div>
          <h2 id="benefits-title" className="text-2xl font-bold text-slate-900">
            {t.home.benefitsTitle}
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              { icon: FileText, title: t.home.benefit1Title, body: t.home.benefit1Body },
              { icon: Languages, title: t.home.benefit2Title, body: t.home.benefit2Body },
              { icon: Sparkles, title: t.home.benefit3Title, body: t.home.benefit3Body },
              { icon: ShieldCheck, title: t.home.benefit4Title, body: t.home.benefit4Body },
            ].map((b) => (
              <li key={b.title} className="flex gap-3">
                <b.icon className="mt-0.5 h-5 w-5 shrink-0 text-accent-500" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-slate-900">{b.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{b.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <Card className="bg-amber-50/60 p-6">
          <h2 className="font-semibold text-slate-900">{t.home.limitsTitle}</h2>
          <p className="mt-2 text-sm text-slate-700">{t.home.limitsBody}</p>
          <p className="mt-3 text-xs text-slate-500">{t.common.disclaimer}</p>
        </Card>
      </section>
    </div>
  );
}
