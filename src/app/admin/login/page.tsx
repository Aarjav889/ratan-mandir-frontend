"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { btnPrimary, inputCls } from "@/components/admin/ui";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter your admin email and password.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Could not log in.");
      }
      router.push("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const label = "flex flex-col gap-1.5 text-[13px] font-bold";
  return (
    <div className="flex min-h-screen items-center justify-center bg-maroonDeep p-4">
      <form
        className="flex w-full max-w-[380px] flex-col gap-4 rounded-[14px] border border-line bg-card p-8"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <div>
          <h1 className="font-marcellus text-[30px] font-normal text-maroonDeep">Ratan Mandir</h1>
          <div className="text-sm text-inkSoft">Admin login</div>
        </div>
        <label className={label}>
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} font-normal`} />
        </label>
        <label className={label}>
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} font-normal`} />
        </label>
        {error && <p role="alert" className="text-xs text-maroon">{error}</p>}
        <button type="submit" disabled={isSubmitting} className={`${btnPrimary} !h-12 w-full`}>
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
      </form>
    </div>
  );
}
