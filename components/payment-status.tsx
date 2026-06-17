"use client";

import { useEffect, useState } from "react";

type PaymentStatusProps = {
  paymentId?: string;
};

type PaymentResponse = {
  payment?: {
    id: string;
    type: "SINGLE_CLASS" | "CLASS_PASS";
    status: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
    bookingStatus: string | null;
    classTitle: string | null;
    passName: string | null;
    passCredits: number | null;
  };
  error?: string;
};

export function PaymentStatus({ paymentId }: PaymentStatusProps) {
  const [data, setData] = useState<PaymentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!paymentId) {
      return;
    }

    let isMounted = true;
    let attempts = 0;

    async function fetchStatus() {
      attempts += 1;

      try {
        const response = await fetch(`/api/payments/${paymentId}`);
        const nextData = (await response.json()) as PaymentResponse;

        if (!isMounted) {
          return;
        }

        if (!response.ok) {
          throw new Error(nextData.error ?? "Could not load payment status.");
        }

        setData(nextData);
        setError(null);

        if (nextData.payment?.status === "PENDING" && attempts < 15) {
          window.setTimeout(fetchStatus, 2000);
        }
      } catch (statusError) {
        if (isMounted) {
          setError(
            statusError instanceof Error
              ? statusError.message
              : "Could not load payment status.",
          );
        }
      }
    }

    fetchStatus();

    return () => {
      isMounted = false;
    };
  }, [paymentId]);

  if (!paymentId) {
    return (
      <p className="mt-5 rounded-3xl bg-white p-5 text-black/60 shadow-card">
        No payment ID was provided. If you just checked out, return to your
        account page to confirm the result.
      </p>
    );
  }

  if (error) {
    return <p className="mt-5 rounded-3xl bg-white p-5 text-coral">{error}</p>;
  }

  if (!data?.payment) {
    return (
      <p className="mt-5 rounded-3xl bg-white p-5 text-black/60 shadow-card">
        Checking payment status...
      </p>
    );
  }

  const { payment } = data;

  if (payment.status === "PAID") {
    return (
      <div className="mt-6 rounded-3xl bg-white p-6 text-left shadow-card">
        <p className="font-black text-ink">Payment confirmed</p>
        <p className="mt-2 leading-7 text-black/60">
          {payment.type === "CLASS_PASS"
            ? `${payment.passName ?? "Class pass"} is active with ${payment.passCredits ?? 0} credits available.`
            : `${payment.classTitle ?? "Your class"} is booked.`}
        </p>
      </div>
    );
  }

  if (payment.status === "FAILED") {
    return (
      <p className="mt-6 rounded-3xl bg-white p-6 text-left text-coral shadow-card">
        Payment failed or expired. Please try checkout again.
      </p>
    );
  }

  return (
    <p className="mt-6 rounded-3xl bg-white p-6 text-left text-black/60 shadow-card">
      Stripe has not sent the final webhook yet. Keep the Stripe CLI listener
      running and refresh your account page in a moment.
    </p>
  );
}
