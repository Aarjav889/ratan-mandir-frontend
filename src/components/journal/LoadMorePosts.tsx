"use client";

import { useState } from "react";
import JournalCard from "@/components/journal/JournalCard";
import type { JournalListResponse, JournalPostCard } from "@/lib/journal";

/** "Load more" for the Journal grid: fetches the next page and appends it. */
export default function LoadMorePosts({ category, startPage }: { category?: string; startPage: number }) {
  const [posts, setPosts] = useState<JournalPostCard[]>([]);
  const [page, setPage] = useState(startPage);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMore = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page) });
      if (category) qs.set("category", category);
      const res = await fetch(`/api/journal/posts?${qs}`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as JournalListResponse;
      setPosts((prev) => [...prev, ...data.items]);
      setPage(page + 1);
      setHasMore(data.hasMore);
    } catch {
      setError("Could not load more articles. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {posts.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {posts.map((p) => (
            <JournalCard key={p.slug} post={p} />
          ))}
        </div>
      )}
      {error && <p className="text-center text-sm text-maroon">{error}</p>}
      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="h-11 rounded-[10px] border border-maroon bg-card px-6 text-sm font-bold text-maroon hover:bg-ivoryDeep disabled:opacity-60"
          >
            {loading ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </>
  );
}
