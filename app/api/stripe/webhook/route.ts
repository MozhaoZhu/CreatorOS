import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

import { requireStripeWebhookSecret } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

async function markCheckoutCompleted(session: Stripe.Checkout.Session) {
  const paymentId = session.metadata?.paymentId;

  if (!paymentId) {
    throw new Error("Stripe session is missing paymentId metadata.");
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment || payment.status === "PAID") {
      return;
    }

    if (payment.type === "SINGLE_CLASS") {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          stripePaymentIntentId: paymentIntentId,
        },
      });

      if (payment.bookingId) {
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: { status: "CONFIRMED" },
        });
      }

      return;
    }

    if (payment.type === "CLASS_PASS") {
      const pass =
        payment.passId &&
        (await tx.pass.findUnique({ where: { id: payment.passId } }));

      if (pass) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "PAID",
            paidAt: new Date(),
            stripePaymentIntentId: paymentIntentId,
          },
        });
        return;
      }

      const createdPass = await tx.pass.create({
        data: {
          studentId: payment.studentId,
          name: payment.passName ?? "Class Pass",
          initialCredits: payment.passCredits ?? 0,
          remainingCredits: payment.passCredits ?? 0,
          status: "ACTIVE",
          expiresAt: payment.passExpiresAt,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          passId: createdPass.id,
          stripePaymentIntentId: paymentIntentId,
        },
      });
    }
  });
}

async function markCheckoutExpired(session: Stripe.Checkout.Session) {
  const paymentId = session.metadata?.paymentId;

  if (!paymentId) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });

    if (!payment || payment.status !== "PENDING") {
      return;
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });

    if (payment.bookingId) {
      await tx.booking.update({
        where: { id: payment.bookingId },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
        },
      });
    }
  });
}

async function markPaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  await prisma.payment.updateMany({
    where: { stripePaymentIntentId: paymentIntent.id, status: "PENDING" },
    data: { status: "FAILED" },
  });
}

async function markChargeRefunded(charge: Stripe.Charge) {
  const paymentIntentId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id;

  if (!paymentIntentId) {
    return;
  }

  await prisma.payment.updateMany({
    where: { stripePaymentIntentId: paymentIntentId },
    data: { status: "REFUNDED" },
  });
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 },
    );
  }

  const rawBody = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      requireStripeWebhookSecret(),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid Stripe signature.";

    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await markCheckoutCompleted(event.data.object);
        break;
      case "checkout.session.expired":
        await markCheckoutExpired(event.data.object);
        break;
      case "payment_intent.payment_failed":
        await markPaymentIntentFailed(event.data.object);
        break;
      case "charge.refunded":
        await markChargeRefunded(event.data.object);
        break;
      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Webhook handler failed." },
      { status: 500 },
    );
  }
}
