import { PassCheckoutButton } from "@/components/pass-checkout-button";
import { formatMoney } from "@/lib/format";
import { passProducts } from "@/lib/pass-products";

export default function PassesPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 sm:py-20">
      <p className="text-sm font-black uppercase tracking-widest text-coral">
        Class passes
      </p>
      <h1 className="mt-3 max-w-3xl text-5xl font-black tracking-[-0.05em]">
        Buy credits now, book classes later.
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-black/60">
        Passes add credits to the demo student account after Stripe confirms
        payment through the webhook.
      </p>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        {passProducts.map((product) => (
          <article
            className="rounded-3xl border border-black/5 bg-white p-8 shadow-card"
            key={product.slug}
          >
            <p className="text-sm font-bold uppercase tracking-widest text-plum">
              {product.credits} credits
            </p>
            <h2 className="mt-3 text-3xl font-black">{product.name}</h2>
            <p className="mt-3 min-h-14 leading-7 text-black/60">
              {product.description}
            </p>
            <p className="mt-7 text-4xl font-black">
              {formatMoney(product.pricePence)}
            </p>
            <div className="mt-7">
              <PassCheckoutButton passSlug={product.slug} />
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
