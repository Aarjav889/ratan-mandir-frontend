import type { Metadata } from "next";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { JournalCategory, JournalListResponse } from "@/lib/journal";
import JournalCard from "@/components/journal/JournalCard";
import LoadMorePosts from "@/components/journal/LoadMorePosts";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ratan Mandir Journal",
  description: "Simple reading on practice, traditions and care.",
  alternates: { canonical: `${SITE_URL}/journal` },
};

export default async function JournalPage({ searchParams }: { searchParams: { category?: string } }) {
  const selected = searchParams.category || undefined;
  const [{ categories }, list] = await Promise.all([
    apiGet<{ categories: JournalCategory[] }>("/journal/categories"),
    apiGet<JournalListResponse>(`/journal/posts${selected ? `?category=${encodeURIComponent(selected)}` : ""}`),
  ]);

  const chipCls = (on: boolean) =>
    `flex h-11 flex-none items-center whitespace-nowrap rounded-full border border-maroon px-[18px] text-sm font-bold ${
      on ? "bg-maroon text-white" : "bg-card text-maroon hover:bg-ivoryDeep"
    }`;

  return (
    <div className="mx-auto flex max-w-[1320px] flex-col gap-[22px] px-4 pb-8 pt-5 sm:px-[6%] sm:pb-16 sm:pt-11">
      <div className="flex flex-col gap-2.5 text-left sm:text-center">
        <h1 className="font-marcellus text-3xl text-maroonDeep sm:text-[46px]">Ratan Mandir Journal</h1>
        <p className="leading-relaxed text-inkSoft">Simple reading on practice, traditions and care.</p>
      </div>

      <nav
        aria-label="Journal categories"
        className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-2.5 sm:overflow-visible sm:px-0"
      >
        <Link href="/journal" aria-current={!selected ? "page" : undefined} className={chipCls(!selected)}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/journal?category=${encodeURIComponent(c.slug)}`}
            aria-current={selected === c.slug ? "page" : undefined}
            className={chipCls(selected === c.slug)}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {!list.latest ? (
        <p className="rounded-[14px] border border-line bg-card p-8 text-center text-inkSoft">
          No articles here yet. Please check another category or come back soon.
        </p>
      ) : (
        <>
          <JournalCard post={list.latest} featured />
          {list.items.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {list.items.map((p) => (
                <JournalCard key={p.slug} post={p} />
              ))}
            </div>
          )}
          {list.hasMore && <LoadMorePosts key={selected ?? "all"} category={selected} startPage={2} />}
        </>
      )}
    </div>
  );
}
