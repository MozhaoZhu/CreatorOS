import { NextResponse } from "next/server";

import { BookingError } from "@/lib/booking";

export function jsonError(error: unknown) {
  if (
    error instanceof Error &&
    (error.message.includes("DATABASE_URL") ||
      error.message.includes("STRIPE_SECRET_KEY") ||
      error.message.includes("STRIPE_WEBHOOK_SECRET") ||
      error.message.includes("Stripe Checkout") ||
      error.message.includes("Stripe webhooks"))
  ) {
    return NextResponse.json(
      {
        error:
          "Payments are not configured yet. Add DATABASE_URL and Stripe test keys in .env, then restart the dev server.",
      },
      { status: 503 },
    );
  }

  if (error instanceof BookingError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode },
    );
  }

  const message =
    error instanceof Error ? error.message : "Something went wrong.";

  console.error(error);

  return NextResponse.json({ error: message }, { status: 500 });
}
