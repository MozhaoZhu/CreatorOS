import Link from "next/link";

import { createClassAction } from "@/app/admin/actions";
import { AdminClassForm } from "@/components/admin-class-form";

export default function NewClassPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
      <Link className="text-sm font-bold text-plum hover:text-coral" href="/admin">
        ← Admin dashboard
      </Link>
      <p className="mt-8 text-sm font-black uppercase tracking-widest text-coral">
        Create class
      </p>
      <h1 className="mt-2 text-4xl font-black tracking-tight">
        Add a new class
      </h1>
      <p className="mt-3 text-black/55">
        Create a bookable class and optionally upload a preview video.
      </p>
      <div className="mt-8">
        <AdminClassForm action={createClassAction} submitLabel="Create class" />
      </div>
    </main>
  );
}
