"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/admin/PageHeader";
import Panel from "@/components/admin/Panel";

interface SettingsResponse {
  settings: { trackingWebhookUrl: string; emailCustomerUpdates: boolean };
  courier: { credentialsConfigured: boolean; webhookSecretConfigured: boolean; lastStatusAt: string | null };
}

export default function AdminSettingsPage() {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [url, setUrl] = useState("");
  const [email, setEmail] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((d: SettingsResponse) => {
        setData(d);
        setUrl(d.settings.trackingWebhookUrl);
        setEmail(d.settings.emailCustomerUpdates);
      })
      .catch(() => setMessage("Could not load settings."));
  }, []);

  const save = async () => {
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackingWebhookUrl: url, emailCustomerUpdates: email }),
    });
    setMessage(res.ok ? "Settings saved." : "Could not save settings.");
  };

  const test = async () => {
    const res = await fetch("/api/admin/settings/test-connection", { method: "POST" });
    const d = (await res.json()) as { ok: boolean; message: string };
    setMessage(d.message);
  };

  const connected = data?.courier.credentialsConfigured && data.courier.webhookSecretConfigured;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Settings"
        subtitle="Courier status updates"
        actions={<button type="button" onClick={save} className="min-h-[44px] rounded-card bg-maroon px-5 text-sm font-bold text-ivory hover:bg-maroonDeep">Save changes</button>}
      />
      {message && <p role="status" className="text-sm font-semibold text-maroon">{message}</p>}
      <Panel title="Courier connection">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${connected ? "bg-[#DCF0E2] text-[#1C5E34]" : "bg-[#F6DADA] text-[#8A1C1C]"}`}>
            {data ? (connected ? "Configured" : "Not configured") : "Checking..."}
          </span>
          <span className="text-inkSoft">
            {data?.courier.lastStatusAt ? `Last status received ${new Date(data.courier.lastStatusAt).toLocaleString("en-IN")}` : "No status received yet"}
          </span>
        </div>
        <p className="mt-3 text-sm text-inkSoft">Paid orders can be booked from the order page. The courier login and webhook secret live in server environment variables and are never shown here.</p>
        <button type="button" onClick={test} className="mt-3 min-h-[44px] rounded-card border border-gold/60 px-4 text-sm font-bold text-maroon">Test connection</button>
      </Panel>
      <Panel title="Live status updates">
        <label className="flex flex-col gap-1 text-xs font-bold text-inkSoft">
          Tracking webhook address
          <input value={url} onChange={(e) => setUrl(e.target.value)} className="min-h-[44px] rounded-card border border-line bg-card px-3 text-sm font-normal text-ink" />
        </label>
        <p className="mt-2 text-sm text-inkSoft">Point the courier at this backend address <code>/api/webhooks/courier-tracking</code> and send the secret in the <code>x-api-key</code> header.</p>
        <label className="mt-4 flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} /> Email status updates to customer
        </label>
      </Panel>
    </div>
  );
}
