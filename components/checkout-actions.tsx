"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type CheckoutActionsProps = {
  classSessionId: string;
  isFull: boolean;
};

type ApiResponse = {
  checkoutUrl?: string;
  error?: string;
};

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await response.json()) as ApiResponse;

  if (!response.ok) {
    throw new Error(data.error ?? "Request failed.");
  }

  return data;
}

export function CheckoutActions({
  classSessionId,
  isFull,
}: CheckoutActionsProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  async function buySingleClass() {
    setIsLoading(true);
    setMessage(null);

    try {
      const data = await postJson("/api/checkout/single-class", {
        classSessionId,
      });

      if (!data.checkoutUrl) {
        throw new Error("Stripe did not return a checkout URL.");
      }

      window.location.href = data.checkoutUrl;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Checkout failed.");
      setIsLoading(false);
    }
  }

  async function bookWithPass() {
    setIsLoading(true);
    setMessage(null);

    try {
      await postJson("/api/bookings/use-pass", { classSessionId });
      setMessage("Booked successfully. One pass credit was used.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Booking failed.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        className="w-full rounded-2xl bg-coral px-5 py-3 font-bold text-white transition hover:bg-plum disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isFull || isLoading}
        onClick={buySingleClass}
        type="button"
      >
        {isFull ? "Class is full" : "Buy single class"}
      </button>

      <button
        className="w-full rounded-2xl border border-white/20 px-5 py-3 font-bold text-white transition hover:border-white/45 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isFull || isLoading}
        onClick={bookWithPass}
        type="button"
      >
        Book with pass credit
      </button>

      {message ? (
        <p className="rounded-2xl bg-white/10 p-3 text-sm leading-6 text-white/80">
          {message}
        </p>
      ) : null}
    </div>
  );
}
