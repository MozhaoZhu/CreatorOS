import {
  BookingStatus,
  ClassStatus,
  PaymentStatus,
  PaymentType,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";

const confirmedBookingStatuses = [
  BookingStatus.CONFIRMED,
  BookingStatus.ATTENDED,
];

function monthRange(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));

  return { start, end };
}

export async function getAdminDashboardData() {
  const { start, end } = monthRange();

  const [
    monthlyRevenue,
    totalBookings,
    upcomingClasses,
    recentClasses,
    students,
  ] = await Promise.all([
    prisma.payment.aggregate({
      where: {
        status: PaymentStatus.PAID,
        paidAt: { gte: start, lt: end },
      },
      _sum: { amountPence: true },
    }),
    prisma.booking.count({
      where: { status: { in: confirmedBookingStatuses } },
    }),
    prisma.classSession.findMany({
      where: {
        startsAt: { gte: new Date() },
        status: { not: ClassStatus.CANCELLED },
      },
      include: {
        bookings: {
          where: { status: { in: confirmedBookingStatuses } },
          include: { student: { include: { user: true } } },
          orderBy: { bookedAt: "asc" },
        },
        _count: {
          select: {
            bookings: {
              where: { status: { in: confirmedBookingStatuses } },
            },
          },
        },
      },
      orderBy: { startsAt: "asc" },
    }),
    prisma.classSession.findMany({
      where: {
        status: { not: ClassStatus.CANCELLED },
      },
      include: {
        bookings: {
          where: { status: { in: confirmedBookingStatuses } },
          include: {
            student: { include: { user: true } },
            payment: true,
            pass: { include: { payment: true } },
          },
          orderBy: { bookedAt: "asc" },
        },
      },
      orderBy: { startsAt: "desc" },
      take: 12,
    }),
    prisma.student.findMany({
      include: {
        user: true,
        passes: true,
        bookings: {
          where: { status: { in: confirmedBookingStatuses } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const classRevenue = recentClasses.map((classSession) => {
    const singleClassRevenuePence = classSession.bookings.reduce(
      (total, booking) => {
        if (
          booking.payment?.status === PaymentStatus.PAID &&
          booking.payment.type === PaymentType.SINGLE_CLASS
        ) {
          return total + booking.payment.amountPence;
        }

        return total;
      },
      0,
    );

    const passCreditRevenuePence = classSession.bookings.reduce(
      (total, booking) => {
        if (!booking.pass?.payment || booking.pass.initialCredits < 1) {
          return total;
        }

        return total + Math.round(
          booking.pass.payment.amountPence / booking.pass.initialCredits,
        );
      },
      0,
    );

    const passBookings = classSession.bookings.filter((booking) => booking.passId)
      .length;

    return {
      id: classSession.id,
      title: classSession.title,
      startsAt: classSession.startsAt,
      status: classSession.status,
      bookingsCount: classSession.bookings.length,
      singleClassRevenuePence,
      passCreditRevenuePence,
      totalEstimatedRevenuePence:
        singleClassRevenuePence + passCreditRevenuePence,
      passBookings,
    };
  });

  const studentCredits = students.map((student) => ({
    id: student.id,
    name: student.user.name,
    email: student.user.email,
    bookingsCount: student.bookings.length,
    remainingCredits: student.passes.reduce(
      (total, pass) =>
        pass.status === "ACTIVE" ? total + pass.remainingCredits : total,
      0,
    ),
  }));

  return {
    monthStart: start,
    monthlyRevenuePence: monthlyRevenue._sum.amountPence ?? 0,
    totalBookings,
    upcomingClasses,
    classRevenue,
    studentCredits,
  };
}
