"use server";

import { z } from "zod";
import { getQuote, saveQuote } from "@/lib/quotes";
import { isDateBookable } from "@/lib/catalog";

/**
 * Persist bundle state from the builder.
 *
 * The client computes prices optimistically so the rail moves without a round
 * trip, but nothing it sends is trusted: only selection ids, guest count and cap
 * cross the boundary, and `saveQuote` re-normalises the guest count. Money never
 * travels from the client — checkout recomputes the total from these rows.
 */

const schema = z.object({
  quoteId: z.string().uuid(),
  selections: z.record(z.string().uuid(), z.string().uuid()),
  guestCount: z.number().int(),
  budgetCapCents: z.number().int().nonnegative(),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function persistBundle(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid bundle payload" };
  }

  try {
    // The date is checked, not trusted: it must still be open at this venue.
    let eventDate: string | undefined;
    if (parsed.data.eventDate) {
      const quote = await getQuote(parsed.data.quoteId);
      if (quote && (await isDateBookable(quote.venue_id, parsed.data.eventDate))) {
        eventDate = parsed.data.eventDate;
      }
    }

    await saveQuote(parsed.data.quoteId, {
      eventDate,
      selections: parsed.data.selections,
      guestCount: parsed.data.guestCount,
      budgetCapCents: parsed.data.budgetCapCents,
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not save your bundle",
    };
  }
}
