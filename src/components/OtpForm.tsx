"use client";

import { useEffect, useState } from "react";
import { useAuth, type OtpChannel } from "@/context/AuthContext";
import { normalizeMobile } from "@/lib/mobile";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const inputCls =
  "rounded-card border border-line bg-ivory px-3 py-2 font-mulish text-sm text-ink outline-none focus:border-gold";

/**
 * Send-code / enter-code form shared by login (mode "login") and by the
 * account page when a logged-in customer adds another login method (mode "link").
 */
export default function OtpForm({
  mode,
  allowedChannels = ["whatsapp", "email"],
  onDone,
}: {
  mode: "login" | "link";
  allowedChannels?: OtpChannel[];
  onDone: () => void;
}) {
  const { sendOtp, verifyOtp, linkSendOtp, linkVerifyOtp } = useAuth();
  const [channel, setChannel] = useState<OtpChannel>(allowedChannels[0]);
  const [identifier, setIdentifier] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const clean = (): string | null => {
    if (channel === "whatsapp") {
      const n = normalizeMobile(identifier);
      if (!n) setError("Enter a valid 10-digit Indian mobile number.");
      return n;
    }
    const e = identifier.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) {
      setError("Enter a valid email address.");
      return null;
    }
    return e;
  };

  const send = async () => {
    setError(null);
    const id = clean();
    if (!id) return;
    setBusy(true);
    try {
      const r = await (mode === "login" ? sendOtp : linkSendOtp)(channel, id);
      setSentTo(id);
      setCode("");
      setCooldown(r.resendAfter ?? 45);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") await verifyOtp(channel, sentTo!, code, name.trim() || undefined);
      else await linkVerifyOtp(channel, sentTo!, code);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const btn =
    "w-full rounded-card bg-maroon px-6 py-3 font-mulish text-sm font-bold text-ivory shadow-soft transition-colors hover:bg-maroonDeep disabled:cursor-not-allowed disabled:opacity-60";

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4">
        <p className="font-mulish text-sm text-inkSoft">
          We sent a 6-digit code to {channel === "whatsapp" ? "WhatsApp on" : ""} <b>{sentTo}</b>. It expires in 5
          minutes.
        </p>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="6-digit code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className={`${inputCls} text-center text-lg tracking-widest`}
        />
        {error && <p className="font-mulish text-xs text-maroon">{error}</p>}
        <button type="button" onClick={verify} disabled={busy} className={btn}>
          {busy ? "Checking..." : mode === "login" ? "Verify & Continue" : "Verify"}
        </button>
        <div className="flex justify-between font-mulish text-xs text-inkSoft">
          <button type="button" onClick={() => setSentTo(null)} className="hover:text-maroon">
            Change {channel === "whatsapp" ? "number" : "email"}
          </button>
          <button
            type="button"
            onClick={send}
            disabled={busy || cooldown > 0}
            className="hover:text-maroon disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {allowedChannels.length > 1 && (
        <div className="grid grid-cols-2 gap-2 rounded-card bg-ivory p-1 font-mulish text-sm">
          {allowedChannels.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setChannel(c);
                setIdentifier("");
                setError(null);
              }}
              className={`rounded-card px-3 py-2 font-semibold ${
                channel === c ? "bg-maroon text-ivory" : "text-inkSoft"
              }`}
            >
              {c === "whatsapp" ? "WhatsApp" : "Email"}
            </button>
          ))}
        </div>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="font-mulish text-xs font-semibold text-inkSoft">
          {channel === "whatsapp" ? "WhatsApp Mobile Number" : "Email Address"}
        </span>
        <input
          type={channel === "whatsapp" ? "tel" : "email"}
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className={inputCls}
        />
      </label>
      {mode === "login" && (
        <label className="flex flex-col gap-1.5">
          <span className="font-mulish text-xs font-semibold text-inkSoft">Your Name (new customers)</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </label>
      )}
      {error && <p className="font-mulish text-xs text-maroon">{error}</p>}
      <button type="button" onClick={send} disabled={busy} className={btn}>
        {busy ? "Sending..." : channel === "whatsapp" ? "Send code on WhatsApp" : "Send code to email"}
      </button>
    </div>
  );
}
