import { UserRole } from "@prisma/client";

import { requireDatabaseUrl } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export async function getOrCreateDemoStudent() {
  requireDatabaseUrl();

  const email = process.env.DEMO_STUDENT_EMAIL ?? "student@stepandflow.test";

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Demo Student",
      role: UserRole.STUDENT,
    },
  });

  return prisma.student.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });
}
