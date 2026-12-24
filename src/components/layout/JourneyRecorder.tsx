"use client";

import { useEffect } from "react";
import {
  JOURNEY_COOKIE,
  JOURNEY_MAX_AGE,
  parseJourney,
  serializeJourney,
  type Journey,
} from "@/lib/journey";

/**
 * Merges this page's booking links into the journey cookie.
 *
 * Runs in the browser because Server Components can't set cookies. Moving to a
 * different venue's bundle clears checkout and event links that belonged to
 * the previous quote, so the rail never mixes two bundles.
 */
export function JourneyRecorder({ journey }: { journey: Journey }) {
  const serialized = JSON.stringify(journey);

  useEffect(() => {
    const update: Journey = JSON.parse(serialized);
    if (!Object.values(update).some(Boolean)) return;

    const raw = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${JOURNEY_COOKIE}=`))
      ?.slice(JOURNEY_COOKIE.length + 1);
    const current = parseJourney(raw);

    const switchedQuote = update.quoteId && current.quoteId && update.quoteId !== current.quoteId;
    const base = switchedQuote ? { bundle: current.bundle } : current;
    const next = { ...base, ...Object.fromEntries(Object.entries(update).filter(([, v]) => v)) };

    document.cookie = `${JOURNEY_COOKIE}=${serializeJourney(next)}; path=/; max-age=${JOURNEY_MAX_AGE}; samesite=lax`;
  }, [serialized]);

  return null;
}
