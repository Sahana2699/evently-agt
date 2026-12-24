"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Kicker, NmButton, NmInset, NmSurface } from "@/components/ui";
import { getCurrentAccount } from "@/lib/account";
import {
  BALANCE_DUE_DAYS_BEFORE_EVENT,
  DEPOSIT_RATE,
  MIN_BOOKING_LEAD_DAYS,
} from "@/lib/pricing";

/**
 * Support chat: one conversation between the couple and Evently.
 *
 * Common questions are answered instantly from the same constants the pricing
 * engine uses, so an answer can't drift from what checkout actually does.
 * Anything else is a message to the support team. There is no support inbox
 * yet, so those are kept in this browser and the thread says so plainly — no
 * invented replies. When a support backend exists, swap the storage here.
 */

interface ChatMessage {
  id: string;
  from: "you" | "evently";
  body: string;
  sentAt: string;
  /** Instant answers from the help topics, as opposed to a person's reply. */
  automatic?: boolean;
}

const TOPICS: { question: string; answer: string }[] = [
  {
    question: "How does the deposit work?",
    answer: `You pay one deposit at checkout — ${DEPOSIT_RATE * 100}% of your event total. That single payment holds the venue and every vendor in your bundle. The rest is due ${BALANCE_DUE_DAYS_BEFORE_EVENT} days before your event.`,
  },
  {
    question: "When is the balance due?",
    answer: `The remaining balance is due ${BALANCE_DUE_DAYS_BEFORE_EVENT} days before your event date. You'll see the exact date in your order summary at checkout and on My event.`,
  },
  {
    question: "How far ahead do I need to book?",
    answer: `Dates open at least ${MIN_BOOKING_LEAD_DAYS} days out, so there's time to take the deposit before the balance falls due and for vendors to prepare.`,
  },
  {
    question: "Can I change my bundle?",
    answer: "Yes — until you pay the deposit, open Build bundle from the menu and change any option or your guest count. The total updates as you go.",
  },
  {
    question: "Are there any hidden fees?",
    answer: "No. The total you see while building your bundle is what checkout charges — no add-ons, minimums or service fees appear later.",
  },
  {
    question: "What's the cancellation policy?",
    answer: "Our cancellation and refund terms are still being finalised. Send us a message with your situation and the team will help.",
  },
];

const CHANGED = "evently-support-changed";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function parse(raw: string): ChatMessage[] {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function SupportChat() {
  // Threads are per account, so two people sharing a browser don't see each
  // other's questions; signed-out visitors get a guest thread.
  const [owner, setOwner] = useState<{ id: string; firstName: string } | null>(null);
  useEffect(() => {
    getCurrentAccount().then((account) =>
      setOwner(account ? { id: account.id, firstName: account.profile.firstName } : { id: "guest", firstName: "" }),
    );
  }, []);
  const key = owner ? `evently_support:${owner.id}` : null;

  const raw = useSyncExternalStore(
    subscribe,
    () => {
      if (!key) return "[]";
      try {
        return localStorage.getItem(key) ?? "[]";
      } catch {
        return "[]";
      }
    },
    () => "[]",
  );
  const messages = useMemo(() => parse(raw), [raw]);

  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  function append(...added: Omit<ChatMessage, "id" | "sentAt">[]) {
    if (!key) return;
    const now = new Date().toISOString();
    const next = [...messages, ...added.map((m) => ({ ...m, id: crypto.randomUUID(), sentAt: now }))];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGED));
    } catch {
      // Storage full or blocked: nothing to persist to.
    }
  }

  function ask(topic: (typeof TOPICS)[number]) {
    append({ from: "you", body: topic.question }, { from: "evently", body: topic.answer, automatic: true });
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    append({ from: "you", body: text });
    setDraft("");
  }

  const greeting = owner?.firstName ? `Hi ${owner.firstName}, how can we help?` : "Hi, how can we help?";

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      <NmInset className="w-full self-start rounded-3xl p-5 lg:w-[300px] lg:shrink-0">
        <Kicker className="mb-1.5">QUICK HELP</Kicker>
        <p className="mb-4 text-[12.5px] font-medium text-[var(--mut)]">Tap a question for an instant answer.</p>
        <ul className="flex flex-col gap-2.5">
          {TOPICS.map((topic) => (
            <li key={topic.question}>
              <NmButton
                onClick={() => ask(topic)}
                disabled={!key}
                className="press w-full rounded-2xl px-4 py-3 text-left text-[13px] font-semibold"
              >
                {topic.question}
              </NmButton>
            </li>
          ))}
        </ul>
      </NmInset>

      <NmSurface elevation={3} className="flex min-h-[480px] min-w-0 flex-1 flex-col rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3 border-b border-[rgba(58,52,47,0.1)] pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ac-strong)] font-serif text-[20px] text-white">
            E
          </span>
          <div>
            <h2 className="text-[16px] font-semibold">Evently support</h2>
            <p className="text-[12px] font-medium text-[var(--mut)]">Help with bookings, payments and your account</p>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto" aria-live="polite">
          <Bubble from="evently" body={`${greeting} Ask us anything about planning or booking your event, or pick a quick question.`} />
          {messages.map((m) => (
            <Bubble
              key={m.id}
              from={m.from}
              body={m.body}
              meta={
                m.from === "evently"
                  ? "Instant answer"
                  : `${formatTime(m.sentAt)} · saved`
              }
            />
          ))}
          <div ref={endRef} />
        </div>

        <form onSubmit={send} className="mt-4 flex gap-3">
          <label htmlFor="support-message" className="sr-only">
            Message Evently support
          </label>
          <input
            id="support-message"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type your question…"
            maxLength={2000}
            disabled={!key}
            className="h-13 min-w-0 flex-1 rounded-[26px] bg-[var(--sf)] px-5 text-[13.5px] nm-in-sm outline-none placeholder:text-[var(--mut)] focus-visible:outline-2"
          />
          <NmButton variant="solid" type="submit" disabled={!draft.trim() || !key} className="press h-13 rounded-[26px] px-6 text-sm">
            Send
          </NmButton>
        </form>
      </NmSurface>
    </div>
  );
}

function Bubble({ from, body, meta }: { from: "you" | "evently"; body: string; meta?: string }) {
  const mine = from === "you";
  return (
    <div className={`animate-rise max-w-[85%] [animation-duration:0.25s] ${mine ? "self-end text-right" : "self-start"}`}>
      <div
        className={
          mine
            ? "inline-block rounded-2xl rounded-br-md bg-[var(--ac-strong)] px-4 py-2.5 text-left text-[13.5px] font-medium text-white"
            : "inline-block rounded-2xl rounded-bl-md bg-[var(--sf)] px-4 py-2.5 text-[13.5px] font-medium leading-relaxed text-[var(--tx)] nm-xs"
        }
      >
        {body}
      </div>
      {meta && <div className="mt-1 text-[11px] font-medium text-[var(--mut)]">{meta}</div>}
    </div>
  );
}
