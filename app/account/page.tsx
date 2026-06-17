import { getDemoStudentAccount } from "@/lib/student-account";
import { formatDateTime, formatMoney } from "@/lib/format";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const account = await getDemoStudentAccount();

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <p className="text-sm font-black uppercase tracking-widest text-coral">
        Demo student account
      </p>
      <h1 className="mt-2 text-4xl font-black tracking-tight">
        Credits and bookings
      </h1>
      <p className="mt-3 text-black/55">
        This page uses the temporary demo student until authentication is added.
      </p>

      <section className="mt-8 rounded-3xl bg-ink p-8 text-white shadow-card">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-white/45">
              Available credits
            </p>
            <p className="mt-3 text-5xl font-black">{account.totalCredits}</p>
          </div>
          <Link
            className="rounded-2xl bg-coral px-5 py-3 text-center font-bold text-white transition hover:bg-plum"
            href="/passes"
          >
            Top up credits
          </Link>
        </div>

        <details className="mt-6 rounded-2xl bg-white/10 p-4">
          <summary className="cursor-pointer font-bold">
            Show passes and expiry
          </summary>
          <div className="mt-4 space-y-3">
            {account.passes.length ? (
              account.passes.map((pass) => (
                <div
                  className="rounded-2xl bg-white p-4 text-ink"
                  key={pass.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-black">{pass.name}</p>
                      <p className="mt-1 text-sm text-black/45">
                        {pass.status.toLowerCase()}
                        {pass.expiresAt
                          ? ` · expires ${formatDateTime(pass.expiresAt)}`
                          : ""}
                      </p>
                    </div>
                    <p className="font-black">
                      {pass.remainingCredits}/{pass.initialCredits}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-white/70">No passes yet.</p>
            )}
          </div>
        </details>
      </section>

      <section className="mt-8 rounded-3xl bg-white p-6 shadow-card">
        <h2 className="text-xl font-black">Bookings and payments</h2>
        <div className="mt-5 space-y-4">
          {account.bookings.length ? (
            account.bookings.map((booking) => (
              <details
                className="rounded-2xl border border-black/5 bg-cream p-4"
                key={booking.id}
              >
                <summary className="flex cursor-pointer flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <p className="font-black">
                      {booking.classSession.title}
                    </p>
                    <p className="mt-1 text-sm text-black/45">
                      {formatDateTime(booking.classSession.startsAt)}
                    </p>
                  </div>
                  <p className="font-black capitalize">
                    {booking.status.toLowerCase().replace("_", " ")}
                  </p>
                </summary>
                <div className="mt-4 grid gap-3 border-t border-black/5 pt-4 text-sm text-black/60 md:grid-cols-3">
                  <p>
                    Payment method:{" "}
                    <strong>
                      {booking.payment
                        ? "Single class checkout"
                        : booking.pass
                          ? booking.pass.name
                          : "No payment linked"}
                    </strong>
                  </p>
                  <p>
                    Amount:{" "}
                    <strong>
                      {booking.payment
                        ? formatMoney(booking.payment.amountPence)
                        : booking.pass?.payment
                          ? `Credit from ${formatMoney(
                              Math.round(
                                booking.pass.payment.amountPence /
                                  booking.pass.initialCredits,
                              ),
                            )} pass value`
                          : "n/a"}
                    </strong>
                  </p>
                  <p>
                    Booked: <strong>{formatDateTime(booking.bookedAt)}</strong>
                  </p>
                </div>
              </details>
            ))
          ) : (
            <p className="text-black/55">No bookings yet.</p>
          )}
        </div>
      </section>

      <section className="mt-8 rounded-3xl bg-white p-6 shadow-card">
        <h2 className="text-xl font-black">Payment history</h2>
        <details className="mt-5 rounded-2xl bg-cream p-4">
          <summary className="cursor-pointer font-bold">
            Show recent payments
          </summary>
          <div className="mt-4 space-y-3">
            {account.payments.length ? (
              account.payments.map((payment) => (
                <div
                  className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4"
                  key={payment.id}
                >
                  <div>
                    <p className="font-black">
                      {payment.type === "CLASS_PASS"
                        ? (payment.passName ?? "Class pass top-up")
                        : "Single class"}
                    </p>
                    <p className="mt-1 text-sm text-black/45">
                      {payment.status.toLowerCase()}
                    </p>
                  </div>
                  <p className="font-black">
                    {formatMoney(payment.amountPence)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-black/55">No payments yet.</p>
            )}
          </div>
        </details>
      </section>
    </main>
  );
}
