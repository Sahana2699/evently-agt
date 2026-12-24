"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Escape returns to `href` — unless focus is in a field, where it means "cancel". */
export function EscapeBack({ href }: { href: string }) {
  const router = useRouter();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], details[open]")) return;
      router.push(href);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, href]);

  return null;
}
