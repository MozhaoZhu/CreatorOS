import {
  BookingStatus,
  ClassLevel,
  ClassStatus,
  type ClassSession,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type ClassWithAvailability = ClassSession & {
  bookedPlaces: number;
  placesLeft: number;
};

const now = new Date();

function nextWeekday(
  weekday: number,
  hour: number,
  minute = 0,
  weeksAhead = 0,
) {
  const date = new Date();
  const daysUntilWeekday = (weekday - date.getUTCDay() + 7) % 7 || 7;

  date.setUTCDate(date.getUTCDate() + daysUntilWeekday + weeksAhead * 7);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

const beginnerStartsAt = nextWeekday(3, 18, 30);
const improverStartsAt = nextWeekday(0, 15);
const openLevelStartsAt = nextWeekday(0, 18);
const capacityHoldingStatuses = [
  BookingStatus.PENDING_PAYMENT,
  BookingStatus.CONFIRMED,
  BookingStatus.ATTENDED,
];

// This fallback keeps the first UI milestone runnable before PostgreSQL is
// configured. Once DATABASE_URL points to a migrated database, Prisma data is
// used automatically.
const demoClasses: ClassSession[] = [
  {
    id: "demo-beginner-foundations",
    title: "Beginner Foundations",
    description:
      "Build confidence with core grooves, rhythm, and a friendly introduction to choreography.",
    level: ClassLevel.BEGINNER,
    instructor: "Mia Chen",
    location: "Coppermaker Studio 1",
    previewVideoUrl: null,
    audioPreviewUrl: null,
    startsAt: beginnerStartsAt,
    endsAt: addMinutes(beginnerStartsAt, 75),
    capacity: 18,
    pricePence: 1500,
    status: ClassStatus.PUBLISHED,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "demo-improver-choreography",
    title: "Improver Choreography",
    description:
      "Develop musicality, transitions, and performance detail through a complete routine.",
    level: ClassLevel.IMPROVER,
    instructor: "Mia Chen",
    location: "Coppermaker Studio 2",
    previewVideoUrl: null,
    audioPreviewUrl: null,
    startsAt: improverStartsAt,
    endsAt: addMinutes(improverStartsAt, 90),
    capacity: 16,
    pricePence: 1700,
    status: ClassStatus.PUBLISHED,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "demo-open-level-sunday",
    title: "Open Level Sunday Session",
    description:
      "An energetic mixed-level class focused on movement quality and dancing together.",
    level: ClassLevel.OPEN,
    instructor: "Mia Chen",
    location: "Coppermaker Studio 1",
    previewVideoUrl: null,
    audioPreviewUrl: null,
    startsAt: openLevelStartsAt,
    endsAt: addMinutes(openLevelStartsAt, 90),
    capacity: 20,
    pricePence: 1700,
    status: ClassStatus.PUBLISHED,
    createdAt: now,
    updatedAt: now,
  },
];

function withAvailability(
  classSession: ClassSession,
  bookedPlaces = 0,
): ClassWithAvailability {
  return {
    ...classSession,
    bookedPlaces,
    placesLeft: Math.max(classSession.capacity - bookedPlaces, 0),
  };
}

export async function getUpcomingClasses(): Promise<ClassWithAvailability[]> {
  if (!process.env.DATABASE_URL) {
    return demoClasses.map((classSession, index) =>
      withAvailability(classSession, index + 2),
    );
  }

  const sessions = await prisma.classSession.findMany({
    where: {
      status: ClassStatus.PUBLISHED,
      startsAt: { gte: new Date() },
    },
    include: {
      _count: {
        select: {
          bookings: {
            where: { status: { in: capacityHoldingStatuses } },
          },
        },
      },
    },
    orderBy: { startsAt: "asc" },
  });

  return sessions.map(({ _count, ...classSession }) =>
    withAvailability(classSession, _count.bookings),
  );
}

export async function getClassById(
  id: string,
): Promise<ClassWithAvailability | null> {
  if (!process.env.DATABASE_URL) {
    const demoClass = demoClasses.find((classSession) => classSession.id === id);
    return demoClass ? withAvailability(demoClass, 3) : null;
  }

  const session = await prisma.classSession.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          bookings: {
            where: { status: { in: capacityHoldingStatuses } },
          },
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  const { _count, ...classSession } = session;
  return withAvailability(classSession, _count.bookings);
}

export async function getAdminSummary() {
  if (!process.env.DATABASE_URL) {
    return {
      upcomingClasses: demoClasses.length,
      confirmedBookings: 6,
      activePasses: 2,
      paidRevenuePence: 12500,
    };
  }

  const [upcomingClasses, confirmedBookings, activePasses, revenue] =
    await Promise.all([
      prisma.classSession.count({
        where: {
          startsAt: { gte: new Date() },
          status: ClassStatus.PUBLISHED,
        },
      }),
      prisma.booking.count({
        where: { status: { in: ["CONFIRMED", "ATTENDED"] } },
      }),
      prisma.pass.count({ where: { status: "ACTIVE" } }),
      prisma.payment.aggregate({
        where: { status: "PAID" },
        _sum: { amountPence: true },
      }),
    ]);

  return {
    upcomingClasses,
    confirmedBookings,
    activePasses,
    paidRevenuePence: revenue._sum.amountPence ?? 0,
  };
}
