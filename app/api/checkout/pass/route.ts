import { NextRequest, NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { getAppUrl } from "@/lib/env";
import { getPassProduct } from "@/lib/pass-products";
import { prisma } from "@/lib/prisma";
import { getOrCreateDemoStudent } from "@/lib/students";
import { getStripe } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  try {
    const { passSlug } = (await request.json()) as { passSlug?: string };
    const passProduct = passSlug ? getPassProduct(passSlug) : null;

    if (!passProduct) {
      return NextResponse.json(
        { error: "A valid passSlug is required." },
        { status: 400 },
      );
    }

    const student = await getOrCreateDemoStudent();
    const expiresAt = new Date();
    expiresAt.setUTCDate(expiresAt.getUTCDate() + 180);

    const payment = await prisma.payment.create({
      data: {
        studentId: student.id,
        type: "CLASS_PASS",
        status: "PENDING",
        amountPence: passProduct.pricePence,
        currency: "gbp",
        passName: passProduct.name,
        passCredits: passProduct.credits,
        passExpiresAt: expiresAt,
      },
    });

    const appUrl = getAppUrl();
    const stripe = getStripe();

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "gbp",
            unit_amount: passProduct.pricePence,
            product_data: {
              name: passProduct.name,
              description: passProduct.description,
            },
          },
        },
      ],
      metadata: {
        paymentId: payment.id,
        kind: "class_pass",
      },
      success_url: `${appUrl}/checkout/success?paymentId=${payment.id}`,
      cancel_url: `${appUrl}/passes?checkout=cancelled`,
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        stripeCheckoutSessionId: checkoutSession.id,
        stripePaymentIntentId:
          typeof checkoutSession.payment_intent === "string"
            ? checkoutSession.payment_intent
            : checkoutSession.payment_intent?.id,
      },
    });

    return NextResponse.json({ checkoutUrl: checkoutSession.url });
  } catch (error) {
    return jsonError(error);
  }
}
