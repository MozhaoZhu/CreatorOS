import {
  BookingStatus,
  ClassLevel,
  ClassStatus,
  PassStatus,
  PaymentStatus,
  PaymentType,
  PrismaClient,
  UserRole,
} from "@prisma/client";

const prisma = new PrismaClient();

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

async function main() {
  // Upsert makes the seed safe to run more than once.
  const admin = await prisma.user.upsert({
    where: { email: "admin@stepandflow.test" },
    update: {},
    create: {
      email: "admin@stepandflow.test",
      name: "Mia Chen",
      role: UserRole.ADMIN,
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: "student@stepandflow.test" },
    update: {},
    create: {
      email: "student@stepandflow.test",
      name: "Alex Morgan",
      role: UserRole.STUDENT,
    },
  });

  const student = await prisma.student.upsert({
    where: { userId: studentUser.id },
    update: {},
    create: {
      userId: studentUser.id,
      phone: "07000 000000",
    },
  });

  // Clear only demo records so seed output remains predictable in development.
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.pass.deleteMany();
  await prisma.classSession.deleteMany();

  const beginnerStartsAt = nextWeekday(3, 18, 30);
  const improverStartsAt = nextWeekday(0, 15);
  const openLevelStartsAt = nextWeekday(0, 18);

  const beginner = await prisma.classSession.create({
    data: {
      title: "Beginner Foundations",
      description:
        "Build confidence with core grooves, rhythm, and a friendly introduction to choreography.",
      level: ClassLevel.BEGINNER,
      instructor: admin.name,
      location: "Coppermaker Studio 1",
      startsAt: beginnerStartsAt,
      endsAt: addMinutes(beginnerStartsAt, 75),
      capacity: 18,
      pricePence: 1500,
      status: ClassStatus.PUBLISHED,
    },
  });

  await prisma.classSession.createMany({
    data: [
      {
        title: "Improver Choreography",
        description:
          "Develop musicality, transitions, and performance detail through a complete routine.",
        level: ClassLevel.IMPROVER,
        instructor: admin.name,
        location: "Coppermaker Studio 2",
        startsAt: improverStartsAt,
        endsAt: addMinutes(improverStartsAt, 90),
        capacity: 16,
        pricePence: 1700,
        status: ClassStatus.PUBLISHED,
      },
      {
        title: "Open Level Sunday Session",
        description:
          "An energetic mixed-level class focused on movement quality and dancing together.",
        level: ClassLevel.OPEN,
        instructor: admin.name,
        location: "Coppermaker Studio 1",
        startsAt: openLevelStartsAt,
        endsAt: addMinutes(openLevelStartsAt, 90),
        capacity: 20,
        pricePence: 1700,
        status: ClassStatus.PUBLISHED,
      },
    ],
  });

  const pass = await prisma.pass.create({
    data: {
      studentId: student.id,
      name: "5 Class Pass",
      initialCredits: 5,
      remainingCredits: 4,
      status: PassStatus.ACTIVE,
      expiresAt: nextWeekday(0, 23, 59, 12),
    },
  });

  const booking = await prisma.booking.create({
    data: {
      studentId: student.id,
      classSessionId: beginner.id,
      passId: pass.id,
      status: BookingStatus.CONFIRMED,
    },
  });

  await prisma.payment.create({
    data: {
      studentId: student.id,
      passId: pass.id,
      type: PaymentType.CLASS_PASS,
      status: PaymentStatus.PAID,
      amountPence: 6500,
      paidAt: new Date(),
    },
  });

  console.log(
    `Seeded ${admin.email}, ${studentUser.email}, 3 classes, 1 pass, and booking ${booking.id}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
