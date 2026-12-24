import { describe, expect, it } from "vitest";
import { EMPTY_PROFILE } from "@/lib/account";
import { daysUntil, personalTagline } from "@/lib/welcome";

const today = new Date(2026, 9, 22);

describe("personalTagline", () => {
  it("weaves the whole profile into the tag-line", () => {
    const { headline, sub } = personalTagline(
      {
        ...EMPTY_PROFILE,
        firstName: "Maya",
        eventType: "Wedding",
        eventDate: "2027-05-15",
        guestCount: 120,
        city: "Fort Worth",
        vibe: "Garden",
        completed: true,
      },
      today,
    );
    expect(headline).toBe("Your garden wedding for 120 guests in Fort Worth — one place, one price, one deposit.");
    expect(sub).toBe("205 days to go, and we'll keep the open air, the greenery and the golden hour behind a single running total.");
  });

  it("reads cleanly when only the required answers are given", () => {
    const { headline, sub } = personalTagline({ ...EMPTY_PROFILE, eventType: "Other celebration" }, today);
    expect(headline).toBe("Your celebration — one place, one price, one deposit.");
    expect(sub).toBe("Whenever the date lands, we'll keep the venue and everything around it behind a single running total.");
  });
});

describe("daysUntil", () => {
  it("rejects malformed dates", () => {
    expect(daysUntil("", today)).toBeNull();
    expect(daysUntil("2027-5-1", today)).toBeNull();
  });
});
