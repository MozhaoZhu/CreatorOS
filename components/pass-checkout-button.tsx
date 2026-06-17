"use client";

import { useState } from "react";

type PassCheckoutButtonProps = {
  passSlug: string;
};

export function PassCheckoutButton({ passSlug }: PassCheckoutButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function startCheckout() {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/checkout/pass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passSlug }),
      });
      const data = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Could not start checkout.");
      }

      if (!data.checkoutUrl) {
        throw new Error("Stripe did not return a checkout URL.");
      }

      window.location.href = data.checkoutUrl;
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Could not start checkout.",
      );
      setIsLoading(false);
    }
  }

  return (
    <div>
      <button
        className="w-full rounded-2xl bg-coral px-5 py-3 font-bold text-white transition hover:bg-plum disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isLoading}
        onClick={startCheckout}
        type="button"
      >
        {isLoading ? "Opening Stripe..." : "Buy pass"}
      </button>
      {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
    </div>
  );
}
