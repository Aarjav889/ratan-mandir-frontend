"use client";

import { useEffect, useMemo, useState } from "react";
import { formatInr } from "@/lib/format";
import { normalizeMobile } from "@/lib/mobile";

interface CustomerView {
  id: string;
  name: string;
  email: string | null;
  loginPhone: string | null;
  phone: string | null;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/admin/customers")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load customers.");
        return res.json();
      })
      .then((data: { customers: CustomerView[] }) => setCustomers(data.customers))
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);

  const [editing, setEditing] = useState<CustomerView | null>(null);
  const [mobile, setMobile] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openEdit = (c: CustomerView) => {
    setEditing(c);
    setMobile(c.loginPhone ?? "");
    setSaveError(null);
  };

  const saveLogin = async () => {
    if (!editing) return;
    if (!normalizeMobile(mobile)) {
      setSaveError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/admin/customers/${editing.id}/login`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not save.");
      setCustomers((prev) =>
        prev ? prev.map((c) => (c.id === editing.id ? { ...c, loginPhone: body.customer.loginPhone } : c)) : prev
      );
      setEditing(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    if (!customers) return null;
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.email ?? "").toLowerCase().includes(q) ||
        (c.phone ?? "").includes(q) ||
        (c.loginPhone ?? "").includes(q)
    );
  }, [customers, query]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-marcellus text-2xl text-maroonDeep">Customers</h1>
        <input
          placeholder="Search name, email or phone..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-xs rounded-card border border-line bg-card px-3 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
        />
      </div>

      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && customers === null && <p className="text-sm text-inkSoft">Loading...</p>}
      {filtered && filtered.length === 0 && (
        <p className="font-mulish text-sm text-inkSoft">No customers found.</p>
      )}

      {filtered && filtered.length > 0 && (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line text-xs font-semibold uppercase tracking-wide text-inkSoft">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b border-line text-sm last:border-0">
                  <td className="px-4 py-3 text-ink">{c.name}</td>
                  <td className="px-4 py-3 text-inkSoft">
                    <div>{c.email ?? "—"}</div>
                    <div className="text-xs">Login: {c.loginPhone ?? "not set"}</div>
                    {c.phone && <div className="text-xs">Contact: {c.phone}</div>}
                  </td>
                  <td className="px-4 py-3 text-inkSoft">{c.orderCount}</td>
                  <td className="px-4 py-3 font-semibold text-maroon">{formatInr(c.totalSpent.toString())}</td>
                  <td className="px-4 py-3 text-inkSoft">
                    {new Date(c.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="text-xs font-semibold text-maroon hover:underline"
                    >
                      Set login
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex w-full max-w-sm flex-col gap-4 rounded-card bg-card p-6 shadow-soft">
            <h2 className="font-marcellus text-lg text-maroonDeep">Set login for {editing.name}</h2>
            <p className="font-mulish text-xs text-inkSoft">
              Sets the mobile number this customer logs in with. They receive a one-time code on WhatsApp.
            </p>
            <input
              type="tel"
              placeholder="Login mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="rounded-card border border-line bg-ivory px-3 py-2 font-mulish text-sm outline-none focus:border-gold"
            />
            {saveError && <p className="font-mulish text-xs text-maroon">{saveError}</p>}
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setEditing(null)} className="text-sm text-inkSoft">
                Cancel
              </button>
              <button
                type="button"
                onClick={saveLogin}
                disabled={saving}
                className="rounded-card bg-maroon px-4 py-2 text-sm font-bold text-ivory disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
