"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/admin/PageHeader";
import { btnGhost, cardCls } from "@/components/admin/ui";

interface ReviewView {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  isVerified: boolean;
  createdAt: string;
  product: { name: string; slug: string };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/reviews")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load reviews.");
        return res.json();
      })
      .then((data: { reviews: ReviewView[] }) => setReviews(data.reviews))
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setReviews((prev) => prev?.filter((r) => r.id !== id) ?? null);
    } catch {
      setError("Could not delete that review. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const list = reviews ?? [];
  const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;
  const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Reviews" subtitle="Read and remove product reviews" />
      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && reviews === null && <p className="text-sm text-inkSoft">Loading...</p>}

      {reviews && (
        <div className="flex flex-wrap items-start gap-4">
          <section className={`${cardCls} flex-[1_1_300px]`}>
            <h2 className="mb-2 font-marcellus text-xl font-normal">Rating summary</h2>
            <div className="mb-3 text-[34px] font-extrabold">{avg.toFixed(1)} <span className="text-sm font-normal text-inkSoft">out of 5 · {list.length} reviews</span></div>
            <div className="flex flex-col gap-2.5 text-sm">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = list.filter((r) => r.rating === n).length;
                return (
                  <div key={n}>
                    <div className="flex justify-between"><span>{n} star</span><strong>{c}</strong></div>
                    <div className="mt-1 h-2 rounded bg-maroon" style={{ width: `${list.length ? Math.max(c ? 3 : 0, (c / list.length) * 100) : 0}%` }} />
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5">
            {list.length === 0 && <p className="text-sm text-inkSoft">No reviews yet.</p>}
            {list.map((r) => (
              <section key={r.id} className={cardCls}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <strong>{r.product.name}</strong>
                    <div className="text-xs text-inkSoft">
                      {r.customerName} · <span role="img" aria-label={`${r.rating} out of 5 stars`}>{stars(r.rating)}</span> · {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      {r.isVerified ? " · Verified" : ""}
                    </div>
                  </div>
                  <button type="button" onClick={() => handleDelete(r.id)} disabled={deletingId === r.id} className={btnGhost}>{deletingId === r.id ? "Removing..." : "Remove"}</button>
                </div>
                <p className="mt-2.5 text-sm">{r.comment}</p>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
