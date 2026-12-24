import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { Kicker, NmInset, cx } from "@/components/ui";
import { BackLink } from "@/components/discover/BackLink";
import { CategoryIcon } from "@/components/discover/CategoryIcon";
import { EscapeBack } from "@/components/discover/EscapeBack";
import { formatEventDate } from "@/components/discover/EventSummary";
import { listCategories, listOptions } from "@/lib/catalog";
import { DISCOVER_CATEGORIES, findCategory } from "@/lib/discover";
import { JOURNEY_COOKIE, parseJourney } from "@/lib/journey";
import { formatMoney } from "@/lib/money";
import { optionCost } from "@/lib/pricing";
import { discoverHref, hubHref, parseDiscoverParams } from "@/lib/search-params";

// Only the known categories exist; anything else is a real 404 rather than a
// not-found page streamed under a 200.
export const dynamicParams = false;

export function generateStaticParams() {
  return DISCOVER_CATEGORIES.map((c) => ({ category: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/discover/[category]">) {
  const category = findCategory((await params).category);
  return { title: category ? `${category.title} — Evently` : "Not found — Evently" };
}

/**
 * One service category: every package Evently offers in it, priced for this
 * couple's guest count. Packages aren't booked on their own — each is chosen
 * inside a venue bundle — so the call to action leads there.
 */
export default async function CategoryPage({ params, searchParams }: PageProps<"/discover/[category]">) {
  const category = findCategory((await params).category);
  if (!category) notFound();

  const query = await searchParams;
  const discover = parseDiscoverParams(query);
  if (category.id === "venue") redirect(hubHref(discover, "/discover/venue"));
  if (category.id === "reception") redirect(discoverHref(discover, { use: "reception" }));

  const back = hubHref(discover);
  const groupParam = typeof query.group === "string" ? query.group : undefined;
  const group = category.serviceKeys.find((s) => s.key === groupParam)?.key;

  const [categories, options] = await Promise.all([listCategories(), listOptions([])]);
  const groups = category.serviceKeys
    .map((s) => ({ ...s, row: categories.find((c) => c.key === s.key) }))
    .filter((g) => g.row && (!group || g.key === group))
    .map((g) => ({
      ...g,
      packages: options
        .filter((o) => o.category_id === g.row!.id)
        .sort((a, b) => a.sort_order - b.sort_order),
    }));
  const total = groups.reduce((n, g) => n + g.packages.length, 0);

  const bundle = parseJourney((await cookies()).get(JOURNEY_COOKIE)?.value).bundle;
  const cta = bundle
    ? { href: bundle, label: "Choose in my bundle" }
    : { href: hubHref(discover, "/discover/venue"), label: "Pick a venue to add" };

  const groupHref = (key?: string) => {
    const base = hubHref(discover, `/discover/${category.id}`);
    if (!key) return base;
    return `${base}${base.includes("?") ? "&" : "?"}group=${key}`;
  };

  return (
    <AppShell
      current="discover"
      hrefs={{ discover: back }}
      eventDate={discover.date ? formatEventDate(discover.date) : "Date not set"}
    >
      <EscapeBack href={back} />
      <div className="animate-rise">
        <BackLink href={back} />

        <div className="mb-5 flex items-center gap-4">
          <span
            aria-hidden
            className={cx(
              "flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px]",
              category.ink === "light" ? "text-white" : "text-[#2C2C2C]",
            )}
            style={{ background: category.color }}
          >
            <CategoryIcon name={category.id} size={28} />
          </span>
          <div>
            <h1 className="font-serif text-[32px] leading-tight">{category.title}</h1>
            <p className="text-[13px] font-medium text-[var(--mut)]">
              {total > 0
                ? `${total} ${total === 1 ? "package" : "packages"} · priced for ${discover.guests} guests · offered at every venue`
                : "Coming soon"}
            </p>
          </div>
        </div>

        {category.serviceKeys.length > 1 && (
          <div className="mb-6 flex flex-wrap items-center gap-2.5" role="group" aria-label="Filter packages">
            <Chip href={groupHref()} active={!group}>All</Chip>
            {category.serviceKeys.map((s) => (
              <Chip key={s.key} href={groupHref(s.key)} active={group === s.key}>
                {s.label}
              </Chip>
            ))}
            {group && (
              <Link href={groupHref()} className="ml-1 text-[12.5px] font-semibold text-[var(--ac-strong)] underline-offset-4 hover:underline">
                Clear all filters
              </Link>
            )}
          </div>
        )}

        {total === 0 ? (
          <NmInset className="mx-auto max-w-[520px] rounded-3xl p-10 text-center">
            <Kicker className="mb-3">NO PROVIDERS YET</Kicker>
            <p className="mb-2 text-[17px] font-semibold">We&rsquo;re still building this category.</p>
            <p className="mb-6 text-[13.5px] font-medium text-[var(--tx2)]">
              Providers for {category.title.toLowerCase()} aren&rsquo;t bookable through Evently
              yet. Check back soon — everything else for your day is ready to bundle.
            </p>
            <Link
              href={back}
              className="press inline-flex h-11 items-center rounded-[22px] bg-[var(--ac-strong)] px-6 text-[13px] font-bold text-white nm-2"
            >
              ← Back to Discover
            </Link>
          </NmInset>
        ) : (
          groups.map((g) => (
            <section key={g.key} aria-labelledby={`group-${g.key}`} className="mb-8">
              {groups.length > 1 && (
                <h2 id={`group-${g.key}`} className="mb-3.5 text-[15px] font-bold">
                  {g.label}
                </h2>
              )}
              <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {g.packages.map((option) => {
                  const cost = optionCost(option, discover.guests);
                  return (
                    <li key={option.id} className="flex">
                      <article className="service-card flex w-full flex-col overflow-hidden rounded-3xl bg-[var(--sf)] nm-2">
                        <div
                          aria-hidden
                          className={cx(
                            "flex h-[88px] items-end justify-between px-5 pb-3",
                            category.ink === "light" ? "text-white" : "text-[#2C2C2C]",
                          )}
                          style={{ background: `linear-gradient(135deg, ${category.color}, ${category.color}cc)` }}
                        >
                          <CategoryIcon name={category.id} size={30} />
                          <span className="font-mono text-[10px] font-semibold tracking-[0.12em]">
                            {g.label.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <h3 id={`${option.id}-name`} className="mb-1 text-[16px] font-bold">{option.name}</h3>
                          <p className="mb-1 font-mono text-[13px] font-semibold text-[var(--ac-strong)]">
                            {option.subtitle}
                          </p>
                          <p className="mb-5 text-[12.5px] font-medium text-[var(--mut)]">
                            {option.pricing_mode === "per_guest"
                              ? `${cost === 0 ? "No cost" : formatMoney(cost)} for ${discover.guests} guests`
                              : "Flat price, any guest count"}
                          </p>
                          <Link
                            href={cta.href}
                            aria-describedby={`${option.id}-name`}
                            className="press mt-auto inline-flex h-11 items-center justify-center rounded-[22px] bg-[var(--sf)] px-5 text-[13px] font-bold text-[var(--ac-strong)] nm-1"
                          >
                            {cta.label} <span aria-hidden className="ml-1.5">→</span>
                          </Link>
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </AppShell>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-pressed={active}
      className={cx(
        "rounded-[20px] bg-[var(--sf)] px-[17px] py-2.5 text-[12.5px] font-semibold transition-shadow duration-200",
        active ? "nm-in text-[var(--ac-strong)]" : "nm-sm text-[var(--mut)]",
      )}
    >
      {active && <span aria-hidden>✓ </span>}
      {children}
    </Link>
  );
}
