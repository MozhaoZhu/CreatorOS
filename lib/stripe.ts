import Stripe from "stripe";

import { requireStripeSecretKey } from "@/lib/env";

let stripeClient: Stripe | null = null;

export function getStripe() {
  if (!stripeClient) {
    stripeClient = new Stripe(requireStripeSecretKey(), {
      apiVersion: "2026-05-27.dahlia",
    });
  }

  return stripeClient;
}
