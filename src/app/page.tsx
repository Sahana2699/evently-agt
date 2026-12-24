import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Kicker, NmInset, NmSurface, cx } from "@/components/ui";
import { ProfileMenu } from "@/components/auth/ProfileMenu";
import { SignedInRedirect } from "@/components/auth/SignedInRedirect";
import { DEMO_AUTO_SIGN_IN_OFF, SIGNED_IN_HINT } from "@/lib/account";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import glasshouseCeremony from "@/assets/landing/glasshouse-ceremony.jpg";
import floralAisle from "@/assets/landing/white-floral-aisle.jpg";
import gardenTerrace from "@/assets/landing/garden-terrace-ceremony.jpg";
import longTable from "@/assets/landing/long-table-florals.jpg";
import candlelitTable from "@/assets/landing/candlelit-table.webp";

export const metadata = {
  title: "Evently — book and budget your event in one place",
};

const PROMISES: {
  kicker: string;
  title: string;
  body: string;
  image: StaticImageData;
  alt: string;
}[] = [
  {
    kicker: "ONE MARKETPLACE",
    image: gardenTerrace,
    alt: "Rows of wooden chairs set for an outdoor ceremony on a garden terrace",
    title: "Venues with their full service menu attached",
    body: "Every listing arrives with pre-vetted catering, bar, photography, decor and entertainment already priced — not a phone number and a promise.",
  },
  {
    kicker: "ONE PRICE",
    image: longTable,
    alt: "A long dinner table laid with glassware and bright floral centrepieces",
    title: "A live budget with nothing hidden behind it",
    body: "The total moves as you choose. No add-ons, minimums or service fees that surface after you're committed.",
  },
  {
    kicker: "ONE DEPOSIT",
    image: candlelitTable,
    alt: "A candlelit place setting with a gold-rimmed charger, menu card and roses",
    title: "A single payment holds the venue and every vendor",
    body: "One transaction locks the date across your whole roster. The balance is due 30 days out, not scattered across a dozen contracts.",
  },
];

/**
 * The landing page is for visitors who aren't signed in. Anyone who is goes
 * straight to their dashboard — checked on the server so the page never
 * flashes, with a client-side check as a backstop.
 */
async function isSignedIn(): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    return Boolean(data.user);
  }
  // Preview mode signs visitors in to the demo account unless they signed out.
  const jar = await cookies();
  return jar.get(SIGNED_IN_HINT)?.value === "1" || jar.get(DEMO_AUTO_SIGN_IN_OFF)?.value !== "1";
}

export default async function LandingPage() {
  if (await isSignedIn()) redirect("/dashboard");

  return (
    <main className="flex min-h-full justify-center p-4 sm:p-8">
      <SignedInRedirect to="/dashboard" />
      <NmSurface elevation={4} className="w-full max-w-[1280px] rounded-[20px] p-6 sm:p-14">
        <header className="flex justify-end">
          <ProfileMenu />
        </header>

        <div className="animate-rise mx-auto mt-8 flex max-w-[760px] flex-col items-center text-center sm:mt-4">
          <Kicker className="mb-6">DALLAS–FORT WORTH · NOW BOOKING</Kicker>
          {/* The wordmark is the page's h1; the tag-line sits under it, smaller. */}
          <h1 className="font-serif text-[88px] leading-[0.95] tracking-[-0.02em] text-[var(--ac-strong)] sm:text-[148px]">
            Evently
          </h1>
          <p className="mt-4 mb-6 text-[19px] font-semibold tracking-[-0.01em] sm:text-[22px]">
            Book the whole day in one place.
          </p>
          <p className="mb-10 max-w-[600px] text-[14px] font-medium leading-relaxed text-[var(--tx2)] sm:text-[15px]">
            Planning a wedding means coordinating eight to fifteen vendors, each
            with its own contract, deposit and inbox. Evently puts the venue and
            everything around it behind one running total and one deposit.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/venues"
              className="press flex h-13 items-center rounded-[26px] bg-[var(--ac-strong)] px-8 text-sm font-bold text-white nm-2 hover:brightness-95"
            >
              Browse venues
            </Link>
            <Link
              href="/auth/signup"
              className="press flex h-13 items-center rounded-[26px] bg-[var(--sf)] px-7 text-sm font-bold text-[var(--ac-strong)] nm-2"
            >
              Create a free account
            </Link>
          </div>
          <span className="mt-4 text-[13px] font-medium text-[var(--mut)]">
            No account needed to build a budget.
          </span>
        </div>

        {/* Photo mosaic: the day the product is for, framed like every other
            raised surface so the photography sits inside the clay system. */}
        <section
          aria-label="Real celebrations"
          className="animate-rise mt-14 grid gap-5 [animation-delay:0.15s] lg:h-[520px] lg:grid-cols-3 lg:grid-rows-2"
        >
          <Photo
            image={glasshouseCeremony}
            alt="A couple exchanging vows in a glass-walled ceremony hall under hanging greenery and a chandelier"
            label="CEREMONY"
            caption="Glass, greenery and golden light"
            preload
            sizes="(min-width: 1024px) 800px, 100vw"
            className="h-[300px] sm:h-[400px] lg:col-span-2 lg:row-span-2 lg:h-auto"
          />
          <Photo
            image={floralAisle}
            alt="A white aisle lined with cascading white florals leading to a floral arch"
            label="DECOR & FLORALS"
            caption="Priced into your bundle"
            sizes="(min-width: 1024px) 400px, 100vw"
            className="h-[240px] lg:h-auto"
          />
          <NmInset className="flex flex-col justify-center rounded-[22px] p-7">
            <Kicker className="mb-3">ONE BOOKING</Kicker>
            <p className="mb-2 font-serif text-[30px] leading-tight">Ceremony to last dance.</p>
            <p className="mb-5 text-[13px] font-medium leading-relaxed text-[var(--tx2)]">
              Venue, catering, bar, photography, decor and entertainment — chosen
              together, priced together, held with one deposit.
            </p>
            <Link
              href="/venues"
              className="text-[13px] font-bold text-[var(--ac-strong)] underline-offset-4 hover:underline"
            >
              Explore venues →
            </Link>
          </NmInset>
        </section>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {PROMISES.map((promise) => (
            <NmSurface
              key={promise.kicker}
              elevation={2}
              className="promise-card group relative overflow-hidden rounded-3xl"
            >
              <div className="relative h-[180px] overflow-hidden">
                <Image
                  src={promise.image}
                  alt={promise.alt}
                  fill
                  placeholder="blur"
                  sizes="(min-width: 1024px) 400px, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
              </div>
              {/* Accent bar that grows in on hover — colour isn't the only cue,
                  the card also lifts. */}
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 z-10 h-1 origin-left scale-x-0 bg-[var(--ac)] transition-transform duration-300 group-hover:scale-x-100"
              />
              <div className="p-6">
                <Kicker className="mb-3.5 transition-colors duration-300 group-hover:text-[var(--ac-strong)]">
                  {promise.kicker}
                </Kicker>
                <h2 className="mb-2.5 text-[17px] font-semibold leading-snug">
                  {promise.title}
                </h2>
                <p className="text-[13px] font-medium leading-relaxed text-[var(--tx2)]">
                  {promise.body}
                </p>
              </div>
            </NmSurface>
          ))}
        </div>
      </NmSurface>
    </main>
  );
}

/**
 * A framed photo with a soft gradient and a small caption. The image zooms a
 * touch on hover; the frame carries the same raised shadow as the cards.
 */
function Photo({
  image,
  alt,
  label,
  caption,
  sizes,
  preload = false,
  className,
}: {
  image: StaticImageData;
  alt: string;
  label: string;
  caption: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  return (
    <figure className={cx("group relative overflow-hidden rounded-[22px] nm-2", className)}>
      <Image
        src={image}
        alt={alt}
        fill
        preload={preload}
        placeholder="blur"
        sizes={sizes}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-[rgba(30,24,20,0.78)] via-[rgba(30,24,20,0.22)] to-transparent"
      />
      <figcaption className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <div className="mb-1 font-mono text-[10px] font-semibold tracking-[0.14em] text-white/80">{label}</div>
        <div className="font-serif text-[22px] leading-tight text-white sm:text-[26px]">{caption}</div>
      </figcaption>
    </figure>
  );
}
