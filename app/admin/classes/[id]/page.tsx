import Link from "next/link";
import { notFound } from "next/navigation";

import { cancelClassAction, updateClassAction } from "@/app/admin/actions";
import { AdminClassForm } from "@/components/admin-class-form";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

type EditClassPageProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export default async function EditClassPage({ params }: EditClassPageProps) {
  const { id } = await params;
  const classSession = await prisma.classSession.findUnique({
    where: { id },
    include: {
      bookings: {
        include: { student: { include: { user: true } } },
        orderBy: { bookedAt: "asc" },
      },
    },
  });

  if (!classSession) {
    notFound();
  }

  const updateAction = updateClassAction.bind(null, classSession.id);
  const cancelAction = cancelClassAction.bind(null, classSession.id);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
      <Link className="text-sm font-bold text-plum hover:text-coral" href="/admin">
        ← Admin dashboard
      </Link>
      <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-coral">
            Edit class
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">
            {classSession.title}
          </h1>
          <p className="mt-3 text-black/55">
            {formatDateTime(classSession.startsAt)} · {classSession.location}
          </p>
        </div>
        <form action={cancelAction}>
          <button
            className="rounded-2xl border border-coral px-5 py-3 font-bold text-coral transition hover:bg-coral hover:text-white"
            type="submit"
          >
            Cancel class and refund
          </button>
        </form>
      </div>

      {classSession.previewVideoUrl || classSession.audioPreviewUrl ? (
        <section className="mt-8 max-w-2xl rounded-3xl bg-white p-5 shadow-card">
          <h2 className="text-lg font-black">Current previews</h2>
          {classSession.previewVideoUrl ? (
            <video
              className="mt-4 aspect-video w-full rounded-2xl bg-black object-contain"
              controls
              preload="metadata"
              src={classSession.previewVideoUrl}
            />
          ) : null}
          {classSession.audioPreviewUrl ? (
            <audio
              className="mt-4 w-full"
              controls
              preload="metadata"
              src={classSession.audioPreviewUrl}
            />
          ) : null}
        </section>
      ) : null}

      <section className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <AdminClassForm
          action={updateAction}
          classSession={classSession}
          submitLabel="Save changes"
        />

        <aside className="rounded-3xl bg-white p-6 shadow-card">
          <h2 className="text-xl font-black">Attendees</h2>
          <div className="mt-5 space-y-3">
            {classSession.bookings.length ? (
              classSession.bookings.map((booking) => (
                <div className="rounded-2xl bg-cream p-4" key={booking.id}>
                  <p className="font-bold">{booking.student.user.name}</p>
                  <p className="mt-1 text-sm text-black/45">
                    {booking.student.user.email}
                  </p>
                  <p className="mt-1 text-sm capitalize text-black/45">
                    {booking.status.toLowerCase().replace("_", " ")}
                  </p>
                </div>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-black/15 p-4 text-sm text-black/55">
                No attendees yet.
              </p>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}
