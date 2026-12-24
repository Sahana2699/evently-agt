"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { NmButton } from "@/components/ui";
import { publicEnv } from "@/lib/env";
import { formatMoneyExact } from "@/lib/money";

/**
 * Card entry for the deposit.
 *
 * Card details go straight from the browser to Stripe via Elements — they never
 * touch an Evently server, which keeps the whole application out of PCI scope.
 * The amount is fixed server-side on the PaymentIntent; this component only
 * confirms it.
 */
export function DepositForm({
  clientSecret,
  bookingId,
  deposit,
  backHref,
}: {
  clientSecret: string;
  bookingId: string;
  deposit: number;
  backHref: string;
}) {
  const stripePromise = useMemo(
    () => loadStripe(publicEnv().NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY),
    [],
  );

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: "flat",
          variables: {
            colorBackground: "#efe9e2",
            colorText: "#3a342f",
            colorPrimary: "#9a5149",
            colorDanger: "#9a5149",
            fontFamily: "var(--font-sans), system-ui, sans-serif",
            borderRadius: "16px",
            spacingUnit: "4px",
          },
        },
      }}
    >
      <PaymentFields bookingId={bookingId} deposit={deposit} backHref={backHref} />
    </Elements>
  );
}

function PaymentFields({
  bookingId,
  deposit,
  backHref,
}: {
  bookingId: string;
  deposit: number;
  backHref: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(null);

    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${publicEnv().NEXT_PUBLIC_SITE_URL}/events/${bookingId}`,
      },
    });

    // A resolved promise with no error means Stripe is redirecting. Reaching
    // here always means the payment did not go through.
    if (stripeError) {
      setError(stripeError.message ?? "Your card could not be charged.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <PaymentElement />

      {error && (
        <p
          role="alert"
          className="mt-4 text-[12.5px] font-semibold text-[var(--ac-strong)]"
        >
          {error}
        </p>
      )}

      <div className="mt-5.5 flex flex-wrap gap-3">
        <Link
          href={backHref}
          className="flex h-[50px] items-center rounded-[25px] bg-[var(--sf)] nm-1 px-6 text-[13.5px] font-semibold text-[var(--tx2)]"
        >
          Back to bundle
        </Link>
        <NmButton
          variant="solid"
          type="submit"
          disabled={submitting || !stripe}
          className="h-[50px] flex-1 rounded-[25px] text-sm"
        >
          {submitting ? "Processing…" : `Pay ${formatMoneyExact(deposit)} deposit`}
        </NmButton>
      </div>

      <p className="mt-3.5 text-[11.5px] font-medium leading-snug text-[var(--mut)]">
        Your date is held while you complete payment. The balance is charged
        separately, 30 days before the event.
      </p>
    </form>
  );
}
