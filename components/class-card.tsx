import type { ClassWithAvailability } from "@/lib/classes";
import { formatDateTime, formatMoney } from "@/lib/format";
import Link from "next/link";

type ClassCardProps = {
  classSession: ClassWithAvailability;
};

export function ClassCard({ classSession }: ClassCardProps) {
  return (
    <article className="flex h-full flex-col rounded-3xl border border-black/5 bg-white p-6 shadow-card">
      <div className="mb-5 flex items-start justify-between gap-4">
        <span className="rounded-full bg-sage px-3 py-1 text-xs font-bold uppercase tracking-widest text-ink">
          {classSession.level.toLowerCase()}
        </span>
        <span className="text-sm font-semibold text-plum">
          {formatMoney(classSession.pricePence)}
        </span>
      </div>

      <h2 className="text-2xl font-black tracking-tight text-ink">
        {classSession.title}
      </h2>
      <p className="mt-3 flex-1 leading-7 text-black/60">
        {classSession.description}
      </p>

      <dl className="mt-6 space-y-2 border-t border-black/5 pt-5 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-black/45">When</dt>
          <dd className="text-right font-semibold">
            {formatDateTime(classSession.startsAt)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-black/45">Where</dt>
          <dd className="text-right font-semibold">{classSession.location}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-black/45">Places</dt>
          <dd className="text-right font-semibold">
            {classSession.placesLeft} left
          </dd>
        </div>
      </dl>

      <Link
        className="mt-6 rounded-2xl bg-coral px-5 py-3 text-center font-bold text-white transition hover:-translate-y-0.5 hover:bg-plum"
        href={`/classes/${classSession.id}`}
      >
        View class
      </Link>
    </article>
  );
}
