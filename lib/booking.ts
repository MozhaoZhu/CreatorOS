import {
  BookingStatus,
  ClassStatus,
  PassStatus,
  PaymentStatus,
  PaymentType,
  Prisma,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";

const capacityHoldingStatuses = [
  BookingStatus.PENDING_PAYMENT,
  BookingStatus.CONFIRMED,
  BookingStatus.ATTENDED,
];

export class BookingError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
  }
}

export async function ensureClassHasSpace(
  classSessionId: string,
  tx: Prisma.TransactionClient = prisma,
) {
  const classSession = await tx.classSession.findUnique({
    where: { id: classSessionId },
  });

  if (!classSession || classSession.status !== ClassStatus.PUBLISHED) {
    throw new BookingError("This class is not available for booking.", 404);
  }

  if (classSession.startsAt <= new Date()) {
    throw new BookingError("This class has already started.", 400);
  }

  const bookedPlaces = await tx.booking.count({
    where: {
      classSessionId,
      status: { in: capacityHoldingStatuses },
    },
  });

  if (bookedPlaces >= classSession.capacity) {
    throw new BookingError("This class is full.", 409);
  }

  return { classSession, bookedPlaces };
}

export async function createPendingSingleClassBooking(
  studentId: string,
  classSessionId: string,
) {
  return prisma.$transaction(async (tx) => {
    const { classSession } = await ensureClassHasSpace(classSessionId, tx);

    const existingBooking = await tx.booking.findUnique({
      where: { studentId_classSessionId: { studentId, classSessionId } },
    });

    if (existingBooking?.status === BookingStatus.PENDING_PAYMENT) {
      throw new BookingError(
        "You already started checkout for this class. Finish or cancel that Stripe Checkout first.",
        409,
      );
    }

    if (existingBooking?.status === BookingStatus.CONFIRMED) {
      throw new BookingError(
        "You already have a confirmed booking for this class.",
        409,
      );
    }

    if (existingBooking?.status === BookingStatus.ATTENDED) {
      throw new BookingError("You already attended this class.", 409);
    }

    if (existingBooking?.status === BookingStatus.NO_SHOW) {
      throw new BookingError(
        "You already have a past booking record for this class.",
        409,
      );
    }

    const booking = existingBooking
      ? await tx.booking.update({
          where: { id: existingBooking.id },
          data: {
            passId: null,
            status: BookingStatus.PENDING_PAYMENT,
            cancelledAt: null,
          },
        })
      : await tx.booking.create({
          data: {
            studentId,
            classSessionId,
            status: BookingStatus.PENDING_PAYMENT,
          },
        });

    const payment = await tx.payment.create({
      data: {
        studentId,
        bookingId: booking.id,
        type: PaymentType.SINGLE_CLASS,
        status: PaymentStatus.PENDING,
        amountPence: classSession.pricePence,
        currency: "gbp",
      },
    });

    return { booking, classSession, payment };
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  });
}

export async function bookClassWithPass(
  studentId: string,
  classSessionId: string,
) {
  return prisma.$transaction(async (tx) => {
    await ensureClassHasSpace(classSessionId, tx);

    const existingBooking = await tx.booking.findUnique({
      where: { studentId_classSessionId: { studentId, classSessionId } },
    });

    if (existingBooking?.status === BookingStatus.PENDING_PAYMENT) {
      throw new BookingError(
        "You already started checkout for this class. Finish or cancel that Stripe Checkout first.",
        409,
      );
    }

    if (existingBooking?.status === BookingStatus.CONFIRMED) {
      throw new BookingError(
        "You already have a confirmed booking for this class.",
        409,
      );
    }

    if (existingBooking?.status === BookingStatus.ATTENDED) {
      throw new BookingError("You already attended this class.", 409);
    }

    if (existingBooking?.status === BookingStatus.NO_SHOW) {
      throw new BookingError(
        "You already have a past booking record for this class.",
        409,
      );
    }

    const passes = await tx.pass.findMany({
      where: {
        studentId,
        status: PassStatus.ACTIVE,
        remainingCredits: { gt: 0 },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: [{ expiresAt: "asc" }, { purchasedAt: "asc" }],
    });

    const pass = passes.find((candidate) => candidate.expiresAt) ?? passes[0];

    if (!pass) {
      throw new BookingError("You do not have any active class credits.", 402);
    }

    // updateMany with a credit guard keeps the credit from going negative if
    // two requests try to use the same final credit.
    const passUpdate = await tx.pass.updateMany({
      where: {
        id: pass.id,
        remainingCredits: { gt: 0 },
        status: PassStatus.ACTIVE,
      },
      data: {
        remainingCredits: { decrement: 1 },
        status:
          pass.remainingCredits === 1 ? PassStatus.USED : PassStatus.ACTIVE,
      },
    });

    if (passUpdate.count !== 1) {
      throw new BookingError("That pass no longer has credits available.", 409);
    }

    const booking = existingBooking
      ? await tx.booking.update({
          where: { id: existingBooking.id },
          data: {
            passId: pass.id,
            status: BookingStatus.CONFIRMED,
            cancelledAt: null,
          },
        })
      : await tx.booking.create({
          data: {
            studentId,
            classSessionId,
            passId: pass.id,
            status: BookingStatus.CONFIRMED,
          },
        });

    return { booking, passId: pass.id };
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  });
}
