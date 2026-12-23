"use client";

import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import OtpForm from "@/components/OtpForm";

export default function AccountLoginPage() {
  const router = useRouter();

  const goNext = () => {
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(next && /^\/(?!\/)/.test(next) ? next : "/account/orders");
  };

  return (
    <div className="container-page flex justify-center py-16">
      <div className="flex w-full max-w-md flex-col gap-5 rounded-card border border-line bg-card p-8 shadow-soft">
        <Logo size={72} className="mx-auto" />
        <h1 className="font-marcellus text-2xl text-maroonDeep">Log In or Sign Up</h1>
        <p className="font-mulish text-xs text-inkSoft">
          No password needed. We send a one-time code to your WhatsApp or email. New here? Just enter your details and
          your account is created.
        </p>
        <OtpForm mode="login" onDone={goNext} />
      </div>
    </div>
  );
}
