import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Payments reference bookings and passes, so delete payments first.
  const deletedPayments = await prisma.payment.deleteMany();
  const deletedBookings = await prisma.booking.deleteMany();
  const deletedPasses = await prisma.pass.deleteMany();

  console.log(
    `Reset booking state: deleted ${deletedPayments.count} payments, ${deletedBookings.count} bookings, and ${deletedPasses.count} passes.`,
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
