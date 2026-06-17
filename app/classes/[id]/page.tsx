import { CheckoutActions } from "@/components/checkout-actions";
import { getClassById } from "@/lib/classes";
import { formatDateTime, formatMoney, formatTime } from "@/lib/format";
import Link from "next/link";
import { notFound } from "next/navigation";

type ClassDetailPageProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export default async function ClassDetailPage({
  params,
}: ClassDetailPageProps) {
  const { id } = await params;
  const classSession = await getClassById(id);

  if (!classSession) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 sm:py-20">
      <Link className="text-sm font-bold text-plum hover:text-coral" href="/">
        ← All classes
      </Link>

      <div className="mt-8 grid overflow-hidden rounded-[2rem] bg-white shadow-card lg:grid-cols-[1fr_22rem]">
        <section className="p-8 sm:p-12">
          <span className="rounded-full bg-sage px-3 py-1 text-xs font-black uppercase tracking-widest">
            {classSession.level.toLowerCase()}
          </span>
          <h1 className="mt-6 text-4xl font-black tracking-[-0.04em] sm:text-6xl">
            {classSession.title}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-black/60">
            {classSession.description}
          </p>

          <div className="mt-10 border-t border-black/5 pt-8">
            <h2 className="text-lg font-black">What to expect</h2>
            <p className="mt-3 max-w-2xl leading-7 text-black/60">
              A welcoming warm-up, clear step-by-step teaching, time to practise,
              and a final run together. Wear comfortable clothes and trainers.
            </p>
          </div>
          {classSession.previewVideoUrl || classSession.audioPreviewUrl ? (
            <div className="mt-10 max-w-xl rounded-3xl border border-black/5 bg-cream p-5">
              <h2 className="text-lg font-black">Preview</h2>
              {classSession.previewVideoUrl ? (
                <video
                  className="mt-4 aspect-video w-full rounded-2xl bg-black object-contain"
                  controls
                  preload="metadata"
                  src={classSession.previewVideoUrl}
                />
              ) : null}
              {classSession.audioPreviewUrl ? (
                <div className="mt-4 rounded-2xl bg-white p-4">
                  <p className="mb-3 text-sm font-bold text-black/50">
                    Audio preview
                  </p>
                  <audio
                    className="w-full"
                    controls
                    preload="metadata"
                    src={classSession.audioPreviewUrl}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        <aside className="bg-ink p-8 text-white sm:p-10">
          <p className="text-sm font-bold uppercase tracking-widest text-white/45">
            Class details
          </p>
          <dl className="mt-7 space-y-6">
            <div>
              <dt className="text-sm text-white/45">Date and start time</dt>
              <dd className="mt-1 font-bold">
                {formatDateTime(classSession.startsAt)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-white/45">Finishes</dt>
              <dd className="mt-1 font-bold">
                {formatTime(classSession.endsAt)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-white/45">Studio</dt>
              <dd className="mt-1 font-bold">{classSession.location}</dd>
            </div>
            <div>
              <dt className="text-sm text-white/45">Teacher</dt>
              <dd className="mt-1 font-bold">{classSession.instructor}</dd>
            </div>
            <div>
              <dt className="text-sm text-white/45">Availability</dt>
              <dd className="mt-1 font-bold">
                {classSession.placesLeft} of {classSession.capacity} places left
              </dd>
            </div>
          </dl>

          <div className="mt-10 border-t border-white/10 pt-7">
            <p className="text-3xl font-black">
              {formatMoney(classSession.pricePence)}
            </p>
            <div className="mt-5">
              <CheckoutActions
                classSessionId={classSession.id}
                isFull={classSession.placesLeft === 0}
              />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
