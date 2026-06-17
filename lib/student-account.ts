import { prisma } from "@/lib/prisma";
import { getOrCreateDemoStudent } from "@/lib/students";

export async function getDemoStudentAccount() {
  const student = await getOrCreateDemoStudent();

  const [passes, bookings, payments] = await Promise.all([
    prisma.pass.findMany({
      where: { studentId: student.id },
      orderBy: [{ status: "asc" }, { purchasedAt: "desc" }],
    }),
    prisma.booking.findMany({
      where: { studentId: student.id },
      include: {
        classSession: true,
        pass: { include: { payment: true } },
        payment: true,
      },
      orderBy: { bookedAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { studentId: student.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return {
    student,
    passes,
    bookings,
    payments,
    totalCredits: passes.reduce(
      (total, pass) =>
        pass.status === "ACTIVE" ? total + pass.remainingCredits : total,
      0,
    ),
  };
}
