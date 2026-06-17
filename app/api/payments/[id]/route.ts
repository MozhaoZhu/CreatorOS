import { NextRequest, NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getOrCreateDemoStudent } from "@/lib/students";

type PaymentStatusRouteProps = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, { params }: PaymentStatusRouteProps) {
  try {
    const { id } = await params;
    const student = await getOrCreateDemoStudent();

    const payment = await prisma.payment.findFirst({
      where: {
        id,
        studentId: student.id,
      },
      include: {
        booking: { include: { classSession: true } },
        pass: true,
      },
    });

    if (!payment) {
      return NextResponse.json({ error: "Payment not found." }, { status: 404 });
    }

    return NextResponse.json({
      payment: {
        id: payment.id,
        type: payment.type,
        status: payment.status,
        amountPence: payment.amountPence,
        bookingStatus: payment.booking?.status ?? null,
        classTitle: payment.booking?.classSession.title ?? null,
        passName: payment.pass?.name ?? payment.passName,
        passCredits:
          payment.pass?.remainingCredits ?? payment.passCredits ?? null,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
