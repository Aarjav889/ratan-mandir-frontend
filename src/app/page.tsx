import TrustStrip from "@/components/TrustStrip";
import TrustBand from "@/components/TrustBand";
import ProductCard from "@/components/ProductCard";
import ProductCarousel from "@/components/ProductCarousel";
import PurposeCard from "@/components/PurposeCard";
import TestimonialCard from "@/components/TestimonialCard";
import FaqAccordion from "@/components/FaqAccordion";
import { DEFAULT_FAQS } from "@/lib/faqData";
import MandalaMotif from "@/components/MandalaMotif";
import HeroCarousel from "@/components/HeroCarousel";
import CategoryIconStrip from "@/components/CategoryIconStrip";
import Section from "@/components/Section";
import { PURPOSE_TAXONOMY } from "@/lib/purposeTaxonomy";
import { apiGet } from "@/lib/api";
import type { HeroSlideDto, HomeData } from "@/types/api";

export const revalidate = 0;

export default async function HomePage() {
  const [{ bestsellers, newArrivals, testimonials }, { slides }] = await Promise.all([
    apiGet<HomeData>("/catalog/home"),
    // Hero slides are admin-managed; if the banners API is unavailable (e.g. the
    // migration hasn't run yet) HeroCarousel falls back to a default slide.
    apiGet<{ slides: HeroSlideDto[] }>("/banners/hero").catch(() => ({ slides: [] as HeroSlideDto[] })),
  ]);

  return (
    <>
      {/* Mobile shows the category strip right under the header, above the
          hero banner; desktop keeps the hero first. Visual order only
          (flexbox `order`), so DOM/reading order is unaffected. */}
      <div className="flex flex-col">
        <div className="order-2 md:order-1">
          <HeroCarousel slides={slides} />
        </div>
        <div className="order-1 md:order-2">
          <CategoryIconStrip />
        </div>
      </div>
      <TrustStrip />

      {/* Most Loved — moved up to right after the banner, replacing the
          "Shop By Category" grid (redundant with the category icon strip
          above the banner already covering category navigation). */}
      <Section>
        {bestsellers.length > 0 ? (
          <ProductCarousel title="Most Loved" subtitle="The pieces our customers return for, again and again.">
            {bestsellers.map((product) => (
              <div key={product.productId} className="w-[230px] shrink-0 snap-start sm:w-[260px]">
                <ProductCard product={product} />
              </div>
            ))}
          </ProductCarousel>
        ) : (
          <p className="text-center font-mulish text-sm text-inkSoft">
            Bestsellers will appear here once the catalog is seeded.
          </p>
        )}
      </Section>

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <Section tone="ivoryDeep">
          <ProductCarousel title="New to the Collection" subtitle="Freshly added, still finding their first homes.">
            {newArrivals.map((product) => (
              <div key={product.productId} className="w-[230px] shrink-0 snap-start sm:w-[260px]">
                <ProductCard product={product} />
              </div>
            ))}
          </ProductCarousel>
        </Section>
      )}

      {/* Shop by Purpose */}
      <Section
        heading="Choose What You Seek"
        subtitle="Shop by intention, not just category — find the piece that matches what you're looking for."
      >
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {PURPOSE_TAXONOMY.map((purpose) => (
            <PurposeCard key={purpose.slug} purpose={purpose} />
          ))}
        </div>
      </Section>

      {/* Why Choose Us / Trust & Authenticity */}
      <Section tone="maroonDeep" heading="Authenticity You Can Feel">
        <TrustBand />
      </Section>

      {/* Certificate / Authenticity band */}
      <Section id="authenticity">
        <div className="grid items-center gap-10 rounded-card border border-line bg-card p-10 shadow-soft md:grid-cols-2">
          <div>
            <h2 className="font-marcellus text-3xl text-maroonDeep">
              Every Piece, Certified for Authenticity
            </h2>
            <p className="mt-4 font-mulish text-sm leading-relaxed text-inkSoft">
              Ratan Mandir products are independently lab-tested and certified — for
              Rudraksha, this verifies mukhi count and natural origin; for energy stones, this
              verifies that the stone is natural and untreated. Certificate numbers and
              lab partner details will be listed here and on individual product pages
              ahead of launch.
            </p>
          </div>
          <div className="flex justify-center">
            <MandalaMotif className="h-56 w-56" strokeColor="#7A1620" />
          </div>
        </div>
      </Section>

      {/* Brand story */}
      <Section id="brand-story" tone="ivoryDeep">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="order-2 flex justify-center md:order-1">
            <MandalaMotif className="h-56 w-56" strokeColor="#C9A24B" />
          </div>
          <div className="order-1 md:order-2">
            <h2 className="font-marcellus text-3xl text-maroonDeep">Our Story</h2>
            <p className="mt-4 font-mulish text-sm leading-relaxed text-inkSoft">
              Ratan Mandir began with a simple belief: that Rudraksha and sacred stones carry
              real meaning only when their authenticity is beyond question. What started as
              a small family effort to source genuine beads for our own community has grown
              into a dedicated house for authentic, ethically sourced Rudraksha and
              energy stones — built on transparency, certification, and respect for the
              traditions these pieces come from.
            </p>
          </div>
        </div>
      </Section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <Section heading="What Customers Say">
          <div className="grid gap-5 md:grid-cols-3">
            {testimonials.map((review) => (
              <TestimonialCard key={review.id} review={review} />
            ))}
          </div>
        </Section>
      )}

      {/* FAQ */}
      <Section id="faq" tone="ivoryDeep" heading="Frequently Asked Questions">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: DEFAULT_FAQS.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: { "@type": "Answer", text: faq.answer },
              })),
            }),
          }}
        />
        <FaqAccordion />
      </Section>
    </>
  );
}
