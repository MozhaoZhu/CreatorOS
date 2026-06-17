import { PaymentStatus } from "@/components/payment-status";
import Link from "next/link";

type CheckoutSuccessPageProps = {
  searchParams: Promise<{ paymentId?: string }>;
};

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  const { paymentId } = await searchParams;

  return (
    <main className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="text-sm font-black uppercase tracking-widest text-coral">
        Payment received
      </p>
      <h1 className="mt-4 text-5xl font-black tracking-tight">
        Thanks, your payment is processing.
      </h1>
      <p className="mt-5 text-lg leading-8 text-black/60">
        Stripe will notify this app through the webhook. Once that webhook is
        received, the payment becomes paid, single-class bookings are confirmed,
        and pass credits are added.
      </p>
      <PaymentStatus paymentId={paymentId} />
      <div className="mt-8 flex justify-center gap-3">
        <Link
          className="rounded-2xl bg-ink px-6 py-3 font-bold text-white"
          href="/"
        >
          View classes
        </Link>
        <Link
          className="rounded-2xl border border-black/10 px-6 py-3 font-bold"
          href="/account"
        >
          View account
        </Link>
      </div>
    </main>
  );
}
