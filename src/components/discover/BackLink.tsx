import Link from "next/link";

/** The "← Back to Discover" button at the top of every Discover sub-page. */
export function BackLink({ href, label = "Back to Discover" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="press mb-5 inline-flex h-11 items-center gap-2 rounded-[22px] bg-[var(--sf)] px-5 text-[13px] font-bold text-[var(--ac-strong)] nm-1"
    >
      <span aria-hidden>←</span> {label}
    </Link>
  );
}
