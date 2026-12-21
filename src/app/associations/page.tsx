import Link from "next/link";
import { Suspense } from "react";
import { OrganizationCard } from "@/components/organizations/OrganizationCard";
import { ButtonLink } from "@/components/ui/Button";
import { APP_NAME } from "@/config/app";
import { causeIcon } from "@/lib/organizations/causes";
import { parseLibraryQuery, SORTS, type LibraryQuery } from "@/lib/organizations/library";
import { listCategories, listPublicOrganizations } from "@/lib/organizations/queries";

export const metadata = { title: `Associations — ${APP_NAME}` };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function hrefWith(query: LibraryQuery, patch: Partial<LibraryQuery>) {
  const q = { ...query, ...patch };
  const p = new URLSearchParams();
  if (q.category) p.set("cause", q.category);
  if (q.search) p.set("q", q.search);
  if (q.sort !== "transparence") p.set("tri", q.sort);
  const s = p.toString();
  return s ? `/associations?${s}` : "/associations";
}

async function Library({ searchParams }: { searchParams: SearchParams }) {
  const query = parseLibraryQuery(await searchParams);
  const categories = await listCategories();
  const orgs = await listPublicOrganizations(query, categories);

  return (
    <>
      <nav aria-label="Causes" className="flex flex-wrap gap-2">
        {[{ slug: null as string | null, name: "Toutes les causes" }, ...categories].map((c) => {
          const active = query.category === c.slug;
          return (
            <Link key={c.slug ?? "all"} href={hrefWith(query, { category: c.slug })}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition ${
                active ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink-700 ring-brand-100 hover:bg-brand-50"
              }`}>
              {c.slug && <span aria-hidden="true" className="mr-1.5">{causeIcon(c.slug)}</span>}
              {c.name}
            </Link>
          );
        })}
      </nav>

      <form action="/associations" className="flex flex-col gap-2 sm:flex-row">
        {query.category && <input type="hidden" name="cause" value={query.category} />}
        <input type="search" name="q" defaultValue={query.search} placeholder="Rechercher une association par son nom"
          aria-label="Rechercher une association"
          className="flex-1 rounded-xl border border-brand-100 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-400" />
        <select name="tri" defaultValue={query.sort} aria-label="Trier"
          className="rounded-xl border border-brand-100 bg-white px-3 py-2.5 text-sm">
          {Object.entries(SORTS).map(([v, label]) => <option key={v} value={v}>Trier : {label}</option>)}
        </select>
        <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          Rechercher
        </button>
      </form>

      {orgs.length === 0 ? (
        <p className="rounded-[var(--radius-card)] bg-surface p-8 text-center text-ink-500">
          Aucune association pour cette cause ou cette recherche pour le moment.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orgs.map((o) => <li key={o.id}><OrganizationCard org={o} categories={categories} /></li>)}
        </ul>
      )}
    </>
  );
}

export default function AssociationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Associations vérifiées</h1>
          <p className="mt-2 max-w-2xl text-ink-500">
            Seules les associations vérifiées par {APP_NAME} peuvent recevoir des dons. Chacune est contrôlée
            à la main : existence légale, gouvernance, comptes publics.
          </p>
        </div>
        <ButtonLink href="/bienvenue/association" variant="secondary">Inscrire mon association</ButtonLink>
      </header>
      <Suspense fallback={<p className="text-ink-500">Chargement des associations…</p>}>
        <Library searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
