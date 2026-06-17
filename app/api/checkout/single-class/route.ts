import { NextRequest, NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { createPendingSingleClassBooking } from "@/lib/booking";
import { getAppUrl } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { getOrCreateDemoStudent } from "@/lib/students";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const { classSessionId } = (await request.json()) as {
      classSessionId?: string;
    };

    if (!classSessionId) {
      return NextResponse.json(
        { error: "classSessionId is required." },
        { status: 400 },
      );
    }

    const student = await getOrCreateDemoStudent();
    const { classSession, payment } = await createPendingSingleClassBooking(
      student.id,
      classSessionId,
    );

    const appUrl = getAppUrl();
    const stripe = getStripe();

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "gbp",
            unit_amount: classSession.pricePence,
            product_data: {
              name: classSession.title,
              description: `${formatDateTime(classSession.startsAt)} at ${classSession.location}`,
            },
          },
        },
      ],
      metadata: {
        paymentId: payment.id,
        kind: "single_class",
      },
      success_url: `${appUrl}/checkout/success?paymentId=${payment.id}`,
      cancel_url: `${appUrl}/classes/${classSession.id}?checkout=cancelled`,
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
