import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import type { VenueSummary } from "@/lib/catalog";
import { venuePhoto } from "@/lib/venue-photos";

/**
 * A venue tile on the Discover grid.
 *
 * The card leads with the all-in figure rather than the base rate, because
 * leading with a base rate is the exact behaviour the product exists to fix.
 * The base rate stays visible, labelled, underneath.
 */
export function VenueCard({
  venue,
  href,
}: {
  venue: VenueSummary;
  href: string;
}) {
  const photo = venuePhoto(venue);
  return (
    <Link
      href={href}
      className="group block rounded-[20px] bg-[var(--sf)] nm-2 p-4 transition-shadow duration-200 hover:nm-4"
    >
      {photo ? (
        <div className="relative mb-3.5 h-[150px] overflow-hidden rounded-2xl nm-xs">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          />
          <span className="absolute top-2.5 left-2.5 rounded-full bg-[rgba(30,24,20,0.55)] px-2.5 py-1 font-mono text-[9.5px] font-semibold tracking-[0.1em] text-white backdrop-blur-sm">
            {venue.style.toUpperCase()}
          </span>
        </div>
      ) : (
        <div className="mb-3.5 flex h-[150px] items-center justify-center rounded-2xl nm-placeholder">
          <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--mut)]">
            VENUE PHOTO
          </span>
        </div>
      )}

      <h3 className="mb-1.5 text-[15px] font-semibold leading-tight">
        {venue.name}
      </h3>
      <p className="mb-3.5 text-xs font-medium text-[var(--mut)]">
        {venue.city} · {venue.capacity} guests · {venue.style}
      </p>

      <div className="flex items-baseline justify-between gap-2 border-t border-[rgba(58,52,47,0.09)] pt-3">
        <div>
          <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--mut)]">
            ALL-IN FROM
          </div>
          <div className="text-[15px] font-bold text-[var(--ac-strong)]">
            {formatMoney(venue.allInCents)}
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--mut)]">
            VENUE ONLY
          </div>
          <div className="text-[13px] font-semibold text-[var(--tx2)]">
            {formatMoney(venue.base_rate_cents)}
          </div>
        </div>
      </div>
    </Link>
  );
}
