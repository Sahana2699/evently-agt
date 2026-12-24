import { AppShell } from "@/components/layout/AppShell";
import { NmInset } from "@/components/ui";
import { SupportChat } from "@/components/messages/SupportChat";

export const metadata = { title: "Messages — Evently" };

/** Support and assistance from Evently: quick answers plus a message thread. */
export default function MessagesPage() {
  return (
    <AppShell current="messages">
      <h1 className="mb-1.5 font-serif text-[32px] leading-tight">Messages</h1>
      <p className="mb-5 text-[13px] font-medium text-[var(--mut)]">
        Questions about planning, booking or payments? The Evently team is here to help.
      </p>

      <NmInset size="xs" className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-3" role="status">
        <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ac-strong)]">
          PREVIEW
        </span>
        <span className="text-[12.5px] font-medium text-[var(--tx2)]">
          Quick-help answers work now. Messages you type are saved in this browser and will reach
          the support team once support messaging is connected.
        </span>
      </NmInset>

      <SupportChat />
    </AppShell>
  );
}
