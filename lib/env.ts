export function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function requireDatabaseUrl() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is required for payments and bookings. Browsing works in demo mode, but checkout needs PostgreSQL.",
    );
  }
}

export function requireStripeSecretKey() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey || secretKey === "sk_test_..." || secretKey.includes("...")) {
    throw new Error(
      "A real STRIPE_SECRET_KEY is required for Stripe Checkout. Replace the placeholder in .env with your Stripe test secret key.",
    );
  }

  return secretKey;
}

export function requireStripeWebhookSecret() {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (
    !webhookSecret ||
    webhookSecret === "whsec_..." ||
    webhookSecret.includes("...")
  ) {
    throw new Error(
      "A real STRIPE_WEBHOOK_SECRET is required for Stripe webhooks. Replace the placeholder in .env with the value from `stripe listen`.",
    );
  }

  return webhookSecret;
}
