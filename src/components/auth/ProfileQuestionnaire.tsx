"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Kicker, NmButton, NmField, NmInset, NmSurface, cx } from "@/components/ui";
import { EMPTY_PROFILE, getCurrentAccount, saveProfile, type Profile } from "@/lib/account";
import { CITIES, EVENT_TYPES, VIBES } from "@/lib/welcome";

/**
 * The profile questionnaire: three short pages instead of one long form.
 *
 * Only first name, phone and event type are required — enough to greet them
 * and reach them. Everything else can be "not sure yet", because plenty of
 * people sign up before they have a date or a guest count.
 */

const STEPS = [
  { kicker: "ABOUT YOU", title: "First, who's planning?" },
  { kicker: "YOUR EVENT", title: "What are we celebrating?" },
  { kicker: "YOUR STYLE", title: "How should it feel?" },
] as const;

const labelClass = "text-[12.5px] font-semibold text-[var(--tx2)]";

function Chip({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <NmButton
      pressed={selected}
      onClick={onClick}
      className={cx("flex items-center gap-2 rounded-2xl px-4 py-3 text-left text-[13px]", className)}
    >
      <span
        aria-hidden
        className={cx(
          "h-2 w-2 shrink-0 rounded-full",
          selected ? "bg-[var(--ac)]" : "bg-[var(--shd3)]",
        )}
      />
      <span className="min-w-0">{children}</span>
    </NmButton>
  );
}

export function ProfileQuestionnaire({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getCurrentAccount().then((account) => {
      if (!account) {
        router.replace(`/auth/signup?next=${encodeURIComponent(next)}`);
        return;
      }
      setEmail(account.email);
      setProfile(account.profile);
      setLoading(false);
    });
  }, [router, next]);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) =>
    setProfile((p) => ({ ...p, [key]: value }));

  function validate(): string {
    if (step === 0) {
      if (!profile.firstName.trim()) return "Tell us your first name so we know what to call you.";
      if (profile.phone.replace(/\D/g, "").length < 10) return "Add a phone number with at least 10 digits.";
    }
    if (step === 1 && !profile.eventType) return "Pick the kind of event you're planning.";
    return "";
  }

  async function advance(event: React.FormEvent) {
    event.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }

    setSaving(true);
    const result = await saveProfile({
      ...profile,
      firstName: profile.firstName.trim(),
      lastName: profile.lastName.trim(),
      phone: profile.phone.trim(),
      completed: true,
    });
    if (!result.ok) {
      setSaving(false);
      setError(result.error);
      return;
    }
    router.push(`/welcome?next=${encodeURIComponent(next)}`);
  }

  if (loading) {
    return <p className="text-[13px] font-medium text-[var(--mut)]">Loading your profile…</p>;
  }

  const current = STEPS[step];

  return (
    <div>
      <Kicker className="mb-4">STEP 2 OF 3 · YOUR PROFILE</Kicker>
      <h1 className="mb-1.5 font-serif text-[36px] leading-tight">{current.title}</h1>
      <p className="mb-6 text-[13px] font-medium text-[var(--mut)]">
        A few quick questions so we can tailor venues, vendors and budgets to you.
      </p>

      <ol className="mb-6 flex gap-2" aria-label="Questionnaire progress">
        {STEPS.map((s, i) => (
          <li key={s.kicker} className="flex-1" aria-current={i === step ? "step" : undefined}>
            <NmInset size="xs" className="h-2 rounded-full p-[2px]">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{ width: i <= step ? "100%" : "0%", background: "var(--ac2)" }}
              />
            </NmInset>
            <span className="mt-2 block font-mono text-[9.5px] font-semibold tracking-[0.12em] text-[var(--mut)]">
              {s.kicker}
            </span>
          </li>
        ))}
      </ol>

      <NmSurface elevation={3} className="rounded-3xl p-6">
        <form onSubmit={advance} className="flex flex-col gap-3.5">
          {step === 0 && (
            <>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor="firstName" className={labelClass}>First name</label>
                  <NmField
                    id="firstName"
                    required
                    autoComplete="given-name"
                    value={profile.firstName}
                    onChange={(e) => set("firstName", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="lastName" className={labelClass}>
                    Last name <span className="font-medium text-[var(--mut)]">(optional)</span>
                  </label>
                  <NmField
                    id="lastName"
                    autoComplete="family-name"
                    value={profile.lastName}
                    onChange={(e) => set("lastName", e.target.value)}
                  />
                </div>
              </div>
              <label htmlFor="phone" className={labelClass}>Phone number</label>
              <NmField
                id="phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder="(214) 555-0123"
                value={profile.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
              <label htmlFor="profileEmail" className={labelClass}>Email</label>
              <NmField id="profileEmail" type="email" value={email} readOnly disabled className="opacity-70" />
            </>
          )}

          {step === 1 && (
            <>
              <fieldset>
                <legend className={cx(labelClass, "mb-3")}>Event type</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {EVENT_TYPES.map((type) => (
                    <Chip key={type} selected={profile.eventType === type} onClick={() => set("eventType", type)}>
                      {type}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <div className="mt-2 grid gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor="eventDate" className={labelClass}>
                    Date <span className="font-medium text-[var(--mut)]">(if you have one)</span>
                  </label>
                  <NmField
                    id="eventDate"
                    type="date"
                    value={profile.eventDate}
                    onChange={(e) => set("eventDate", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="guests" className={labelClass}>Guests, roughly</label>
                  <NmField
                    id="guests"
                    type="number"
                    min={1}
                    max={2000}
                    inputMode="numeric"
                    placeholder="120"
                    value={profile.guestCount ?? ""}
                    onChange={(e) => set("guestCount", e.target.value ? Number(e.target.value) : null)}
                  />
                </div>
              </div>
              <label htmlFor="city" className={labelClass}>Where in Dallas–Fort Worth?</label>
              <select
                id="city"
                value={profile.city}
                onChange={(e) => set("city", e.target.value)}
                className="h-13 w-full rounded-2xl bg-[var(--sf)] px-[18px] text-[13.5px] text-[var(--tx)] nm-in-sm outline-none"
              >
                <option value="">Not sure yet</option>
                {CITIES.map((city) => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </>
          )}

          {step === 2 && (
            <>
              <fieldset>
                <legend className={cx(labelClass, "mb-3")}>Pick the vibe that fits best</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {VIBES.map((vibe) => (
                    <Chip key={vibe.id} selected={profile.vibe === vibe.id} onClick={() => set("vibe", vibe.id)}>
                      <span className="block font-semibold">{vibe.id}</span>
                      <span className="block text-[12px] font-medium text-[var(--mut)]">{vibe.blurb}</span>
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <label htmlFor="budget" className={cx(labelClass, "mt-2")}>
                Total budget in dollars <span className="font-medium text-[var(--mut)]">(optional)</span>
              </label>
              <NmField
                id="budget"
                type="number"
                min={1}
                inputMode="numeric"
                placeholder="40000"
                value={profile.budgetDollars ?? ""}
                onChange={(e) => set("budgetDollars", e.target.value ? Number(e.target.value) : null)}
              />
            </>
          )}

          {error && (
            <p role="alert" className="text-[12.5px] font-semibold text-[var(--ac-strong)]">
              {error}
            </p>
          )}

          <div className="mt-2 flex gap-3">
            {step > 0 && (
              <NmButton
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
                className="press h-13 rounded-[26px] px-6 text-sm font-semibold"
              >
                Back
              </NmButton>
            )}
            <NmButton variant="solid" type="submit" disabled={saving} className="press h-13 flex-1 rounded-[26px] text-sm">
              {step < STEPS.length - 1 ? "Continue" : saving ? "Saving…" : "Finish my profile"}
            </NmButton>
          </div>
        </form>
      </NmSurface>
    </div>
  );
}
