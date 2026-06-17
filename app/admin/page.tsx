import Link from "next/link";

import { getAdminDashboardData } from "@/lib/admin-dashboard";
import { formatDateTime, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

type AdminDashboardPageProps = {
  searchParams: Promise<{
    created?: string;
    updated?: string;
    cancelled?: string;
  }>;
};

function statusMessage(searchParams: Awaited<AdminDashboardPageProps["searchParams"]>) {
  if (searchParams.created) {
    return "Class created successfully.";
  }

  if (searchParams.updated) {
    return "Class updated successfully.";
  }

  if (searchParams.cancelled) {
    return "Class cancelled. Direct payments were refunded and pass credits were returned.";
  }

  return null;
}

export default async function AdminDashboardPage({
  searchParams,
}: AdminDashboardPageProps) {
  const [dashboard, resolvedSearchParams] = await Promise.all([
    getAdminDashboardData(),
    searchParams,
  ]);
  const message = statusMessage(resolvedSearchParams);

  const cards = [
    {
      label: "Monthly revenue",
      value: formatMoney(dashboard.monthlyRevenuePence),
    },
    {
      label: "Total bookings",
      value: dashboard.totalBookings.toString(),
    },
    {
      label: "Upcoming classes",
      value: dashboard.upcomingClasses.length.toString(),
    },
    {
      label: "Students",
      value: dashboard.studentCredits.length.toString(),
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-coral">
            Admin dashboard
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">
            Studio overview
          </h1>
          <p className="mt-3 text-black/55">
            Revenue, rosters, student credits, and class operations in one
            place.
          </p>
        </div>
        <Link
          className="rounded-2xl bg-ink px-5 py-3 text-center font-bold text-white transition hover:bg-plum"
          href="/admin/classes/new"
        >
          Create class
        </Link>
      </div>

      {message ? (
        <div className="mt-8 rounded-3xl bg-sage p-5 font-bold text-ink">
          {message}
        </div>
      ) : null}

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <article
            className="rounded-3xl border border-black/5 bg-white p-6 shadow-card"
            key={card.label}
          >
            <p className="text-sm font-semibold text-black/45">{card.label}</p>
            <p className="mt-3 text-3xl font-black">{card.value}</p>
          </article>
        ))}
      </section>

      <section className="mt-10 rounded-3xl bg-white p-6 shadow-card">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-black">Per class revenue</h2>
          <p className="text-sm text-black/45">
            Direct payments plus allocated pass credit value
          </p>
        </div>
        <div className="mt-5 space-y-3">
          {dashboard.classRevenue.length ? (
            dashboard.classRevenue.map((classSession) => (
              <details
                className="rounded-2xl border border-black/5 bg-cream p-4"
                key={classSession.id}
              >
                <summary className="grid cursor-pointer gap-3 md:grid-cols-[1fr_9rem_8rem]">
                  <div>
                    <p className="font-black">{classSession.title}</p>
                    <p className="mt-1 text-sm text-black/45">
                      {formatDateTime(classSession.startsAt)} ·{" "}
                      {classSession.status.toLowerCase()}
                    </p>
                  </div>
                  <p className="font-bold">
                    {formatMoney(classSession.totalEstimatedRevenuePence)}
                  </p>
                  <p className="text-sm text-black/55">
                    {classSession.bookingsCount} bookings
                  </p>
                </summary>
                <div className="mt-4 grid gap-3 border-t border-black/5 pt-4 text-sm text-black/60 md:grid-cols-3">
                  <p>
                    Direct class revenue:{" "}
                    <strong>
                      {formatMoney(classSession.singleClassRevenuePence)}
                    </strong>
                  </p>
                  <p>
                    Pass credit value:{" "}
                    <strong>
                      {formatMoney(classSession.passCreditRevenuePence)}
                    </strong>
                  </p>
                  <p>
                    Pass bookings: <strong>{classSession.passBookings}</strong>
                  </p>
                </div>
              </details>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-black/15 p-6 text-black/55">
              No class revenue yet. Paid single-class bookings will appear here.
            </p>
          )}
        </div>
      </section>

      <section className="mt-10 rounded-3xl bg-white p-6 shadow-card">
        <h2 className="text-xl font-black">Upcoming classes and attendees</h2>
        <div className="mt-5 space-y-4">
          {dashboard.upcomingClasses.length ? (
            dashboard.upcomingClasses.map((classSession) => (
              <details
                className="rounded-3xl border border-black/5 bg-cream p-5"
                key={classSession.id}
              >
                <summary className="flex cursor-pointer flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div>
                    <p className="font-black">{classSession.title}</p>
                    <p className="mt-1 text-sm text-black/45">
                      {formatDateTime(classSession.startsAt)} ·{" "}
                      {classSession.location}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-black/55">
                      {classSession._count.bookings}/{classSession.capacity}{" "}
                      places booked
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      className="rounded-full border border-black/10 px-4 py-2 text-sm font-bold"
                      href={`/admin/classes/${classSession.id}`}
                    >
                      Edit
                    </Link>
                    <Link
                      className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white"
                      href={`/classes/${classSession.id}`}
                    >
                      View
                    </Link>
                  </div>
                </summary>

                <div className="mt-4">
                  {classSession.bookings.length ? (
                    <div className="grid gap-2 md:grid-cols-2">
                      {classSession.bookings.map((booking) => (
                        <div
                          className="rounded-2xl bg-white p-3 text-sm"
                          key={booking.id}
                        >
                          <p className="font-bold">
                            {booking.student.user.name}
                          </p>
                          <p className="text-black/45">
                            {booking.student.user.email}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-2xl border border-dashed border-black/15 p-4 text-sm text-black/55">
                      No attendees booked yet.
                    </p>
                  )}
                </div>
              </details>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-black/15 p-6 text-black/55">
              No upcoming classes yet. Create the next class to start taking
              bookings.
            </p>
          )}
        </div>
      </section>

      <section className="mt-10 rounded-3xl bg-white p-6 shadow-card">
        <h2 className="text-xl font-black">Students and remaining credits</h2>
        <details className="mt-5 rounded-2xl border border-black/5 bg-cream p-4">
          <summary className="cursor-pointer font-bold">
            Show student credit table
          </summary>
        <div className="mt-5 overflow-x-auto">
          {dashboard.studentCredits.length ? (
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead className="text-xs uppercase tracking-wider text-black/45">
                <tr>
                  <th className="border-b border-black/5 py-3 font-bold">
                    Student
                  </th>
                  <th className="border-b border-black/5 py-3 font-bold">
                    Email
                  </th>
                  <th className="border-b border-black/5 py-3 font-bold">
                    Bookings
                  </th>
                  <th className="border-b border-black/5 py-3 font-bold">
                    Credits
                  </th>
                </tr>
              </thead>
              <tbody>
                {dashboard.studentCredits.map((student) => (
                  <tr key={student.id}>
                    <td className="border-b border-black/5 py-4 font-bold">
                      {student.name}
                    </td>
                    <td className="border-b border-black/5 py-4 text-sm text-black/55">
                      {student.email}
                    </td>
                    <td className="border-b border-black/5 py-4">
                      {student.bookingsCount}
                    </td>
                    <td className="border-b border-black/5 py-4 font-black">
                      {student.remainingCredits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="rounded-2xl border border-dashed border-black/15 p-6 text-black/55">
              No students yet. Student records appear after checkout or seed
              data.
            </p>
          )}
        </div>
        </details>
      </section>
    </main>
  );
}
