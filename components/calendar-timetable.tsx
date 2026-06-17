import type { ClassWithAvailability } from "@/lib/classes";
import { formatMoney, formatTime } from "@/lib/format";
import Link from "next/link";

type CalendarTimetableProps = {
  classes: ClassWithAvailability[];
};

function formatDay(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "Europe/London",
  }).format(date);
}

function groupClassesByDay(classes: ClassWithAvailability[]) {
  return classes.reduce<Record<string, ClassWithAvailability[]>>(
    (groups, classSession) => {
      const day = formatDay(classSession.startsAt);

      groups[day] = [...(groups[day] ?? []), classSession];
      return groups;
    },
    {},
  );
}

export function CalendarTimetable({ classes }: CalendarTimetableProps) {
  const classesByDay = groupClassesByDay(classes);
  const days = Object.entries(classesByDay);

  return (
    <div className="overflow-hidden rounded-[2rem] border border-black/5 bg-white shadow-card">
      <div className="grid border-b border-black/5 bg-black/[0.025] px-6 py-4 text-sm font-bold text-black/50 sm:grid-cols-[8rem_1fr_8rem]">
        <span>Day</span>
        <span>Class</span>
        <span className="hidden text-right sm:block">Places</span>
      </div>

      <div className="divide-y divide-black/5">
        {days.map(([day, dayClasses]) => (
          <section
            className="grid gap-4 px-6 py-6 sm:grid-cols-[8rem_1fr]"
            key={day}
          >
            <div>
              <p className="text-sm font-black uppercase tracking-widest text-coral">
                {day.split(" ")[0]}
              </p>
              <p className="mt-1 font-bold text-ink">
                {day.replace(`${day.split(" ")[0]} `, "")}
              </p>
            </div>

            <div className="space-y-4">
              {dayClasses.map((classSession) => (
                <Link
                  className="grid gap-4 rounded-3xl border border-black/5 bg-cream p-5 transition hover:-translate-y-0.5 hover:border-coral/30 hover:bg-white sm:grid-cols-[7rem_1fr_7rem]"
                  href={`/classes/${classSession.id}`}
                  key={classSession.id}
                >
                  <div>
                    <p className="text-2xl font-black text-ink">
                      {formatTime(classSession.startsAt)}
                    </p>
                    <p className="mt-1 text-sm text-black/45">
                      to {formatTime(classSession.endsAt)}
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-sage px-3 py-1 text-[0.7rem] font-black uppercase tracking-widest">
                        {classSession.level.toLowerCase()}
                      </span>
                      <span className="text-sm font-bold text-plum">
                        {formatMoney(classSession.pricePence)}
                      </span>
                    </div>
                    <h3 className="mt-3 text-xl font-black">
                      {classSession.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 leading-6 text-black/55">
                      {classSession.description}
                    </p>
                    <p className="mt-3 text-sm font-semibold text-black/45">
                      {classSession.location}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-4 sm:block sm:text-right">
                    <p className="font-black text-ink">
                      {classSession.placesLeft}
                      <span className="font-semibold text-black/40">
                        /{classSession.capacity}
                      </span>
                    </p>
                    <p className="text-sm text-black/45">places left</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
