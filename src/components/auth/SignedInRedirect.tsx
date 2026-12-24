"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getCurrentAccount } from "@/lib/account";

/**
 * Sends a signed-in visitor on from a page meant for signed-out ones. Backstop
 * for the server-side check, which can't see a session the browser hasn't
 * flagged yet.
 */
export function SignedInRedirect({ to }: { to: string }) {
  const router = useRouter();

  useEffect(() => {
    getCurrentAccount().then((account) => {
      if (account) router.replace(to);
    });
  }, [router, to]);

  return null;
}
