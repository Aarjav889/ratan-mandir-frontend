import { apiGetOrNull } from "@/lib/api";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import { CONSULTATION_MESSAGE, EMAIL, whatsappHref } from "@/lib/contact";

// Shown when a category / sub-category / "what you seek" page has no products yet:
// a friendly message with a way to ask us, plus the Most Loved pieces so the page is never a dead end.
export default async function EmptyListing({ label }: { label?: string }) {
  const home = await apiGetOrNull<{ bestsellers: ProductCardData[] }>("/catalog/home");
  const loved = (home?.bestsellers ?? []).slice(0, 4);
  const wa = whatsappHref(label ? `Hi Ratan Mandir, I'm looking for ${label}. Can you help me choose?` : CONSULTATION_MESSAGE);

  return (
    <div>
      <div className="rounded-card border border-gold/50 bg-card p-6 text-center shadow-soft">
        <p className="font-marcellus text-lg text-maroonDeep">New pieces for this are on the way.</p>
        <p className="mt-1 font-mulish text-sm text-inkSoft">We can help you choose today.</p>
        {wa ? (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-card bg-[#25D366] px-5 font-mulish text-sm font-bold text-white shadow-soft hover:opacity-90"
          >
            Chat with us on WhatsApp
          </a>
        ) : EMAIL ? (
          <a href={`mailto:${EMAIL}`} className="mt-4 inline-flex min-h-[44px] items-center rounded-card bg-maroon px-5 font-mulish text-sm font-bold text-ivory shadow-soft hover:bg-maroonDeep">
            Email us
          </a>
        ) : null}
      </div>

      {loved.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-5 font-marcellus text-2xl text-maroonDeep">Loved by our customers</h2>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {loved.map((product) => (
              <ProductCard key={product.productId ?? product.slug} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
