"use client";

import { useState, type FormEvent } from "react";

const FIELDS = [
  { name: "weight", label: "Weight (kg)", initial: "0.5" },
  { name: "length", label: "Length (cm)", initial: "10" },
  { name: "breadth", label: "Breadth (cm)", initial: "10" },
  { name: "height", label: "Height (cm)", initial: "5" },
] as const;

export default function ShipmentPanel({
  orderId,
  status,
  shipmentId,
  awb,
  courier,
  onCreated,
}: {
  orderId: string;
  status: string;
  shipmentId: string | null;
  awb: string | null;
  courier: string | null;
  onCreated: (shipmentId: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/shipment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(FIELDS.map((f) => [f.name, Number(form.get(f.name))]))),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return setError(body.error ?? "Could not create the shipment.");
      onCreated(body.order.shiprocketShipmentId);
    } catch {
      setError("Could not create the shipment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[14px] border border-line bg-card p-5">
      <h2 className="mb-4 font-marcellus text-xl font-normal text-ink">Shipment</h2>
      {shipmentId || awb ? (
        <div className="flex flex-col gap-1 font-mulish text-xs text-inkSoft">
          {shipmentId && <p>Shiprocket shipment: {shipmentId}</p>}
          <p>{awb ? `AWB ${awb}${courier ? ` · ${courier}` : ""}` : "Choose the courier in Shiprocket to get an AWB."}</p>
        </div>
      ) : status !== "PAID" ? (
        <p className="font-mulish text-xs text-inkSoft">Only paid, unshipped orders can be booked.</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            {FIELDS.map((f) => (
              <label key={f.name} className="flex flex-col gap-1 font-mulish text-xs font-semibold text-inkSoft">
                {f.label}
                <input
                  name={f.name}
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  defaultValue={f.initial}
                  className="min-h-[44px] min-w-0 rounded-card border border-line bg-ivory px-3 text-sm font-normal text-ink"
                />
              </label>
            ))}
          </div>
          {error && <p className="font-mulish text-xs text-maroon">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] rounded-card bg-maroon px-5 text-sm font-bold text-ivory hover:bg-maroonDeep disabled:opacity-60"
          >
            {busy ? "Creating..." : "Create shipment"}
          </button>
        </form>
      )}
    </section>
  );
}
