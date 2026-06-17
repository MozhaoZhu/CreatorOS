"use server";

import {
  Payment,
  BookingStatus,
  ClassLevel,
  ClassStatus,
  PaymentStatus,
  PaymentType,
  PassStatus,
} from "@prisma/client";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

const uploadDir = path.join(process.cwd(), "public", "uploads");

function readString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readNumber(formData: FormData, key: string) {
  const value = Number(readString(formData, key));
  return Number.isFinite(value) ? value : 0;
}

function parseDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Please enter a valid class date and time.");
  }

  return date;
}

async function savePreviewUpload(
  formData: FormData,
  key: "previewVideo" | "audioPreview",
  expectedType: "video/" | "audio/",
) {
  const file = formData.get(key);

  if (!(file instanceof File) || file.size === 0) {
    return null;
  }

  if (!file.type.startsWith(expectedType)) {
    throw new Error(
      expectedType === "video/"
        ? "Preview upload must be a video file."
        : "Audio preview upload must be an audio file.",
    );
  }

  await mkdir(uploadDir, { recursive: true });

  const extension = path.extname(file.name) || (expectedType === "video/" ? ".mp4" : ".mp3");
  const fileName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
  const filePath = path.join(uploadDir, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());

  await writeFile(filePath, buffer);

  return `/uploads/${fileName}`;
}

function readClassPayload(formData: FormData) {
  const startsAt = parseDateTime(readString(formData, "startsAt"));
  const durationMinutes = readNumber(formData, "durationMinutes") || 75;
  const endsAt = new Date(startsAt.getTime() + durationMinutes * 60 * 1000);
  const level = readString(formData, "level") as ClassLevel;
  const status = readString(formData, "status") as ClassStatus;

  if (!Object.values(ClassLevel).includes(level)) {
    throw new Error("Please choose a valid class level.");
  }

  if (!Object.values(ClassStatus).includes(status)) {
    throw new Error("Please choose a valid class status.");
  }

  return {
    title: readString(formData, "title"),
    description: readString(formData, "description"),
    level,
    instructor: readString(formData, "instructor"),
    location: readString(formData, "location"),
    startsAt,
    endsAt,
    capacity: readNumber(formData, "capacity"),
    pricePence: Math.round(readNumber(formData, "pricePounds") * 100),
    status,
  };
}

function assertClassPayload(payload: ReturnType<typeof readClassPayload>) {
  if (!payload.title || !payload.description || !payload.instructor || !payload.location) {
    throw new Error("Please fill in title, description, instructor, and location.");
  }

  if (payload.capacity < 1) {
    throw new Error("Capacity must be at least 1.");
  }

  if (payload.pricePence < 0) {
    throw new Error("Price cannot be negative.");
  }
}

export async function createClassAction(formData: FormData) {
  const payload = readClassPayload(formData);
  assertClassPayload(payload);

  const previewVideoUrl = await savePreviewUpload(formData, "previewVideo", "video/");
  const audioPreviewUrl = await savePreviewUpload(formData, "audioPreview", "audio/");

  await prisma.classSession.create({
    data: {
      ...payload,
      previewVideoUrl,
      audioPreviewUrl,
    },
  });

  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?created=1");
}

export async function updateClassAction(classSessionId: string, formData: FormData) {
  const payload = readClassPayload(formData);
  assertClassPayload(payload);

  const previewVideoUrl = await savePreviewUpload(formData, "previewVideo", "video/");
  const audioPreviewUrl = await savePreviewUpload(formData, "audioPreview", "audio/");

  await prisma.classSession.update({
    where: { id: classSessionId },
    data: {
      ...payload,
      ...(previewVideoUrl ? { previewVideoUrl } : {}),
      ...(audioPreviewUrl ? { audioPreviewUrl } : {}),
    },
  });

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/admin/classes/${classSessionId}`);
  revalidatePath(`/classes/${classSessionId}`);
  redirect("/admin?updated=1");
}

export async function cancelClassAction(classSessionId: string) {
  const classSession = await prisma.classSession.findUnique({
    where: { id: classSessionId },
    include: {
      bookings: {
        where: {
          status: { in: [BookingStatus.CONFIRMED, BookingStatus.ATTENDED] },
        },
        include: {
          payment: true,
          pass: true,
        },
      },
    },
  });

  if (!classSession) {
    throw new Error("Class not found.");
  }

  if (classSession.status === ClassStatus.CANCELLED) {
    redirect("/admin?cancelled=1");
  }

  const singleClassPayments = classSession.bookings
    .map((booking) => booking.payment)
    .filter(
      (payment): payment is Payment =>
        payment?.status === PaymentStatus.PAID &&
        payment.type === PaymentType.SINGLE_CLASS,
    );

  if (singleClassPayments.length > 0) {
    const stripe = getStripe();

    for (const payment of singleClassPayments) {
      if (!payment.stripePaymentIntentId) {
        throw new Error(
          `Cannot refund ${payment.id} because it has no Stripe payment intent ID.`,
        );
      }

      await stripe.refunds.create(
        {
          payment_intent: payment.stripePaymentIntentId,
          reason: "requested_by_customer",
          metadata: {
            classSessionId,
            paymentId: payment.id,
            reason: "class_cancelled",
          },
        },
        {
          idempotencyKey: `class-cancel-${classSessionId}-${payment.id}`,
        },
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.classSession.update({
      where: { id: classSessionId },
      data: { status: ClassStatus.CANCELLED },
    });

    for (const booking of classSession.bookings) {
      if (
        booking.payment?.type === PaymentType.SINGLE_CLASS &&
        booking.payment.status === PaymentStatus.PAID
      ) {
        await tx.payment.update({
          where: { id: booking.payment.id },
          data: { status: PaymentStatus.REFUNDED },
        });
      }

      if (booking.passId && booking.pass) {
        await tx.pass.update({
          where: { id: booking.passId },
          data: {
            remainingCredits: { increment: 1 },
            status:
              booking.pass.status === PassStatus.USED
                ? PassStatus.ACTIVE
                : booking.pass.status,
          },
        });
      }

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });
    }
  });

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/admin/classes/${classSessionId}`);
  revalidatePath(`/classes/${classSessionId}`);
  redirect("/admin?cancelled=1");
}
