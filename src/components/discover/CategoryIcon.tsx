import type { CategoryId } from "@/lib/discover";

type IconName = CategoryId | "ceremony" | "celebrate";

/**
 * Line icons for the Discover categories, drawn inline so they take the
 * card's colour and need no icon library. Decorative: the card title carries
 * the meaning, so they're hidden from screen readers.
 */
const PATHS: Record<IconName, React.ReactNode> = {
  venue: (
    <>
      <path d="M3 21h18M4 10h16M12 3 3.5 8h17L12 3Z" />
      <path d="M6 10v8M10 10v8M14 10v8M18 10v8M4 18h16" />
    </>
  ),
  reception: (
    <>
      <path d="M2 21h20M4 21V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v16" />
      <path d="M9.5 21v-4h5v4M8 8h2M14 8h2M8 12h2M14 12h2" />
    </>
  ),
  catering: (
    <>
      <path d="M6 3v6a2 2 0 0 0 2 2 2 2 0 0 0 2-2V3M8 3v18" />
      <path d="M17 21V3c-1.9 0-3.5 2.2-3.5 5.5S15 13 17 13" />
    </>
  ),
  photo: (
    <>
      <path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.8" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V5.5l11-2.5v12.5" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="15.5" r="3" />
    </>
  ),
  flowers: (
    <>
      <circle cx="12" cy="5.5" r="2.6" />
      <circle cx="15.6" cy="9" r="2.6" />
      <circle cx="12" cy="12.5" r="2.6" />
      <circle cx="8.4" cy="9" r="2.6" />
      <path d="M12 15.5V22M12 19c-1.8 0-3.6-.9-4.5-2.6M12 18c1.8 0 3.6-.9 4.5-2.6" />
    </>
  ),
  cake: (
    <>
      <path d="M3 21h18M5 21v-7a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v7M7.5 13V9.5h9V13" />
      <path d="M5 17c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0M12 9.5V6.5M12 3.5v.6" />
    </>
  ),
  beauty: (
    <>
      <path d="M8.5 21h7v-8.5h-7V21ZM9.5 12.5V7.8L14.5 4v8.5" />
      <path d="M7 21h10" />
    </>
  ),
  ceremony: (
    <>
      <circle cx="9" cy="14.5" r="5" />
      <circle cx="15" cy="14.5" r="5" />
      <path d="m10 6 2-3 2 3-2 2-2-2Z" />
    </>
  ),
  celebrate: (
    <>
      <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21" />
      <path d="m5.6 5.6 2.5 2.5M15.9 15.9l2.5 2.5M18.4 5.6l-2.5 2.5M8.1 15.9l-2.5 2.5" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
};

export function CategoryIcon({ name, size = 32, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
