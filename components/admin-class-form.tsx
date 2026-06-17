import { ClassLevel, ClassStatus, type ClassSession } from "@prisma/client";

function toDateTimeLocal(date?: Date) {
  if (!date) {
    return "";
  }

  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function durationMinutes(classSession?: ClassSession) {
  if (!classSession) {
    return 75;
  }

  return Math.round(
    (classSession.endsAt.getTime() - classSession.startsAt.getTime()) / 60_000,
  );
}

type AdminClassFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  classSession?: ClassSession;
  submitLabel: string;
};

export function AdminClassForm({
  action,
  classSession,
  submitLabel,
}: AdminClassFormProps) {
  return (
    <form
      action={action}
      className="grid gap-6 rounded-3xl bg-white p-6 shadow-card"
      encType="multipart/form-data"
    >
      <label className="grid gap-2">
        <span className="text-sm font-bold text-black/60">Title</span>
        <input
          className="rounded-2xl border border-black/10 px-4 py-3"
          defaultValue={classSession?.title}
          name="title"
          required
        />
      </label>

      <label className="grid gap-2">
        <span className="text-sm font-bold text-black/60">Description</span>
        <textarea
          className="min-h-28 rounded-2xl border border-black/10 px-4 py-3"
          defaultValue={classSession?.description}
          name="description"
          required
        />
      </label>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">Level</span>
          <select
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={classSession?.level ?? ClassLevel.BEGINNER}
            name="level"
          >
            {Object.values(ClassLevel).map((level) => (
              <option key={level} value={level}>
                {level.toLowerCase()}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">Status</span>
          <select
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={classSession?.status ?? ClassStatus.PUBLISHED}
            name="status"
          >
            {Object.values(ClassStatus).map((status) => (
              <option key={status} value={status}>
                {status.toLowerCase()}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">Instructor</span>
          <input
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={classSession?.instructor ?? "Mia Chen"}
            name="instructor"
            required
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">Location</span>
          <input
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={classSession?.location ?? "Coppermaker Studio 1"}
            name="location"
            required
          />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">Starts at</span>
          <input
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={toDateTimeLocal(classSession?.startsAt)}
            name="startsAt"
            required
            type="datetime-local"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">
            Duration minutes
          </span>
          <input
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={durationMinutes(classSession)}
            min={15}
            name="durationMinutes"
            required
            type="number"
          />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">Capacity</span>
          <input
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={classSession?.capacity ?? 16}
            min={1}
            name="capacity"
            required
            type="number"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-bold text-black/60">Price GBP</span>
          <input
            className="rounded-2xl border border-black/10 px-4 py-3"
            defaultValue={
              classSession ? (classSession.pricePence / 100).toString() : "17"
            }
            min={0}
            name="pricePounds"
            required
            step="0.01"
            type="number"
          />
        </label>
      </div>

      <label className="grid gap-2">
        <span className="text-sm font-bold text-black/60">
          Preview video upload
        </span>
        <input
          accept="video/*"
          className="rounded-2xl border border-dashed border-black/20 bg-cream px-4 py-3"
          name="previewVideo"
          type="file"
        />
        {classSession?.previewVideoUrl ? (
          <span className="text-sm text-black/45">
            Current video: {classSession.previewVideoUrl}
          </span>
        ) : null}
      </label>

      <label className="grid gap-2">
        <span className="text-sm font-bold text-black/60">
          Audio preview upload
        </span>
        <input
          accept="audio/*"
          className="rounded-2xl border border-dashed border-black/20 bg-cream px-4 py-3"
          name="audioPreview"
          type="file"
        />
        <span className="text-sm text-black/45">
          MVP upload now; later this can connect to Spotify, Apple Music, or
          another music API.
        </span>
        {classSession?.audioPreviewUrl ? (
          <span className="text-sm text-black/45">
            Current audio: {classSession.audioPreviewUrl}
          </span>
        ) : null}
      </label>

      <button
        className="rounded-2xl bg-ink px-5 py-3 font-bold text-white transition hover:bg-plum"
        type="submit"
      >
        {submitLabel}
      </button>
    </form>
  );
}
