"use client";

import { useEffect, useState } from "react";
import { DELIVERY_RANGE_TEXT } from "@/lib/siteConfig";

interface Estimate {
  pincode: string;
  city: string;
  state: string;
  minDays: number;
  maxDays: number;
  earliest: string;
  latest: string;
  source: "default" | "courier";
}

const STORAGE_KEY = "rm-delivery-pincode";

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

/**
 * "Check delivery time" box. All the numbers come from /api/delivery/estimate,
 * so when a courier API is added on the server this component needs no change.
 * Pass `pincode` to drive it from outside (checkout); otherwise it has its own input.
 */
export default function DeliveryEstimate({ pincode: externalPincode }: { pincode?: string }) {
  const controlled = externalPincode !== undefined;
  const [input, setInput] = useState("");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const check = async (pin: string) => {
    setError(null);
    setEstimate(null);
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError("Enter a valid 6-digit pincode.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/delivery/estimate?pincode=${pin}`);
      if (!res.ok) {
        setError("We couldn't find that pincode.");
        return;
      }
      const data: { estimate: Estimate } = await res.json();
      setEstimate(data.estimate);
      if (!controlled) localStorage.setItem(STORAGE_KEY, pin);
    } catch {
      setError("Could not check delivery right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Standalone: restore the last pincode the shopper checked.
  useEffect(() => {
    if (controlled) return;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setInput(saved);
      void check(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Controlled (checkout): re-check whenever the pincode becomes valid.
  useEffect(() => {
    if (!controlled) return;
    if (/^[1-9]\d{5}$/.test(externalPincode ?? "")) void check(externalPincode!);
    else {
      setEstimate(null);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPincode]);

  return (
    <div className="rounded-card border border-line bg-ivory p-4">
      <p className="font-mulish text-xs font-bold uppercase tracking-wide text-maroonDeep">Delivery estimate</p>

      {!controlled && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void check(input.trim());
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder="Enter pincode"
            aria-label="Delivery pincode"
            className="min-w-0 flex-1 rounded-card border border-line bg-card px-3 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-card border border-maroon px-4 py-2 font-mulish text-xs font-bold text-maroon disabled:opacity-50"
          >
            {loading ? "Checking…" : "Check"}
          </button>
        </form>
      )}

      {error && <p className="mt-2 font-mulish text-xs text-maroon">{error}</p>}
      {estimate && (
        <p className="mt-2 font-mulish text-sm text-ink">
          Delivery to <strong>{estimate.city}, {estimate.state}</strong> in{" "}
          <strong>{estimate.minDays === estimate.maxDays ? estimate.minDays : `${estimate.minDays}–${estimate.maxDays}`}{" "}
            {estimate.source === "courier" ? "days" : "working days"}</strong>
          <span className="block text-xs text-inkSoft">
            Expected {fmt(estimate.earliest)} – {fmt(estimate.latest)}
          </span>
        </p>
      )}
      {!estimate && !error && !loading && (
        <p className="mt-2 font-mulish text-xs text-inkSoft">
          {controlled ? "Enter your pincode to see the delivery time." : `Enter your pincode to see when it can reach you. Usually ${DELIVERY_RANGE_TEXT}.`}
        </p>
      )}
    </div>
  );
}
