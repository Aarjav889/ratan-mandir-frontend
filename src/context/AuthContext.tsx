"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export interface Customer {
  id: string;
  name: string;
  email: string | null;
  loginPhone: string | null;
}

export type OtpChannel = "whatsapp" | "email";

interface AuthContextValue {
  customer: Customer | null;
  isLoading: boolean;
  sendOtp: (channel: OtpChannel, identifier: string) => Promise<{ resendAfter: number }>;
  verifyOtp: (channel: OtpChannel, identifier: string, code: string, name?: string) => Promise<void>;
  /** Logged in: add or change the other login method. */
  linkSendOtp: (channel: OtpChannel, identifier: string) => Promise<{ resendAfter: number }>;
  linkVerifyOtp: (channel: OtpChannel, identifier: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function parseJsonError(res: Response, fallback: string): Promise<never> {
  const body = await res.json().catch(() => ({}));
  throw new Error(body.error ?? fallback);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/account/me")
      .then((res) => res.json())
      .then((data: { customer: Customer | null }) => setCustomer(data.customer))
      .catch(() => setCustomer(null))
      .finally(() => setIsLoading(false));
  }, []);

  const post = async (url: string, payload: unknown, fallback: string) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) await parseJsonError(res, fallback);
    return res.json();
  };

  const sendOtp = useCallback(
    (channel: OtpChannel, identifier: string): Promise<{ resendAfter: number }> =>
      post("/api/account/send-otp", { channel, identifier }, "Could not send the code."),
    []
  );

  const verifyOtp = useCallback(
    async (channel: OtpChannel, identifier: string, code: string, name?: string) => {
      const data: { customer: Customer } = await post(
        "/api/account/verify-otp",
        { channel, identifier, code, name },
        "Could not verify the code."
      );
      setCustomer(data.customer);
    },
    []
  );

  const linkSendOtp = useCallback(
    (channel: OtpChannel, identifier: string): Promise<{ resendAfter: number }> =>
      post("/api/account/link/send-otp", { channel, identifier }, "Could not send the code."),
    []
  );

  const linkVerifyOtp = useCallback(async (channel: OtpChannel, identifier: string, code: string) => {
    const data: { customer: Customer } = await post(
      "/api/account/link/verify-otp",
      { channel, identifier, code },
      "Could not verify the code."
    );
    setCustomer(data.customer);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/account/logout", { method: "POST" });
    setCustomer(null);
  }, []);

  const value: AuthContextValue = {
    customer,
    isLoading,
    sendOtp,
    verifyOtp,
    linkSendOtp,
    linkVerifyOtp,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
