import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiGetOrNull } from "@/lib/api";
import { formatJournalDate, type JournalPostResponse } from "@/lib/journal";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const dynamic = "force-dynamic";

const getPost = (slug: string) => apiGetOrNull<JournalPostResponse>(`/journal/posts/${encodeURIComponent(slug)}`);

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const data = await getPost(params.slug);
  if (!data) return { title: "Article not found | Ratan Mandir Journal" };
  const { post } = data;
  const description = post.metaDescription || post.summary;
  return {
    title: `${post.title} | Ratan Mandir Journal`,
    description,
    alternates: { canonical: `${SITE_URL}/journal/${post.slug}` },
    openGraph: { title: post.title, description, type: "article", publishedTime: post.publishedAt },
  };
}

export default async function JournalArticlePage({ params }: { params: { slug: string } }) {
  const data = await getPost(params.slug);
  if (!data) notFound();
  const { post, readNext } = data;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.metaDescription || post.summary,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    articleSection: post.category.name,
    mainEntityOfPage: `${SITE_URL}/journal/${post.slug}`,
    author: { "@type": "Organization", name: "Ratan Mandir" },
    publisher: { "@type": "Organization", name: "Ratan Mandir" },
  };

  return (
    <article className="mx-auto flex max-w-[780px] flex-col gap-[18px] px-6 pb-16 pt-10 text-base leading-[1.75] sm:text-lg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Link href="/journal" className="self-start py-2 text-[15px] font-bold text-maroon hover:text-maroonDeep">
        ← Back to Journal
      </Link>
      <div className="flex items-center justify-between gap-2.5">
        <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#8A5A12]">{post.category.name}</span>
        <time dateTime={post.publishedAt} className="text-sm text-inkSoft">
          {formatJournalDate(post.publishedAt)}
        </time>
      </div>
      <h1 className="font-marcellus text-[32px] leading-[1.25] text-maroonDeep sm:text-[46px]">{post.title}</h1>
      <p className="border-b-2 border-[#B8893A] pb-[18px] text-inkSoft">{post.summary}</p>

      {/* Body HTML is sanitised server-side (allow-list) before it is stored. */}
      <div className="journal-body" dangerouslySetInnerHTML={{ __html: post.body }} />

      {readNext.length > 0 && (
        <section aria-labelledby="read-next" className="mt-8">
          <h2 id="read-next" className="mb-3 font-marcellus text-[27px] font-normal text-maroonDeep">
            Read next
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {readNext.map((p) => (
              <Link
                key={p.slug}
                href={`/journal/${p.slug}`}
                className="flex flex-col gap-1.5 rounded-[12px] border border-line bg-card p-[18px] text-ink hover:border-gold"
              >
                <span className="text-right text-[13px] text-inkSoft">{formatJournalDate(p.publishedAt)}</span>
                <b>{p.title}</b>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
