import { CalendarTimetable } from "@/components/calendar-timetable";
import { getUpcomingClasses } from "@/lib/classes";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const classes = await getUpcomingClasses();

  return (
    <main>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 pb-16 pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:pt-24">
        <div>
          <p className="mb-5 text-sm font-black uppercase tracking-[0.25em] text-coral">
            Move. Learn. Belong.
          </p>
          <h1 className="max-w-3xl text-5xl font-black leading-[0.96] tracking-[-0.055em] text-ink sm:text-7xl">
            CreatorOS for your next class, pass, and booking flow.
          </h1>
        </div>
        <p className="max-w-xl text-lg leading-8 text-black/60 lg:pb-2">
          Friendly London classes for building confidence, musicality, and
          movement. Pick a level, reserve your place, and come dance with us.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-plum">
              Timetable
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight">
              Calendar view
            </h2>
          </div>
          <p className="hidden text-sm text-black/45 sm:block">
            Times shown in London time
          </p>
        </div>

        {classes.length > 0 ? (
          <CalendarTimetable classes={classes} />
        ) : (
          <div className="rounded-3xl border border-dashed border-black/15 p-10 text-center text-black/55">
            New class dates are being prepared. Check back soon.
          </div>
        )}
      </section>
    </main>
  );
}
