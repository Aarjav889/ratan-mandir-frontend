"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useCart } from "@/context/CartContext";

export interface FreeItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  image: string | null;
}

export interface AppliedCoupon {
  code: string;
}

interface CouponContextValue {
  /** The code the shopper applied (kept even while the cart doesn't qualify). */
  coupon: AppliedCoupon | null;
  /** Short offer text from the server, e.g. "10% off" or "Buy 2 get 1 free". */
  label: string | null;
  /** Money off, as worked out by the server for the current cart. 0 if not applicable. */
  discountAmount: number;
  /** Product added free by a FREE_GIFT coupon, if the cart currently qualifies. */
  freeItem: FreeItem | null;
  /** Why the coupon isn't giving anything right now (e.g. "Add 1 more eligible item"). */
  inactiveReason: string | null;
  isApplying: boolean;
  error: string | null;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => void;
}

const CouponContext = createContext<CouponContextValue | undefined>(undefined);

const STORAGE_KEY = "ratan-mandir-coupon";

interface ServerResult {
  valid: boolean;
  message?: string;
  code?: string;
  label?: string;
  discountAmount: number;
  freeItem?: FreeItem;
}

export function CouponProvider({ children }: { children: ReactNode }) {
  const { items } = useCart();
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ServerResult | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { code?: string };
        if (parsed.code) setCoupon({ code: parsed.code });
      }
    } catch (err) {
      console.warn("Could not read coupon from localStorage", err);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (coupon) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(coupon));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn("Could not persist coupon to localStorage", err);
    }
  }, [coupon, hydrated]);

  const payloadItems = useMemo(
    () => items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.qty, siddh: i.siddh ?? false })),
    [items]
  );

  const evaluate = useCallback(
    async (code: string): Promise<ServerResult> => {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, items: payloadItems }),
      });
      return (await res.json()) as ServerResult;
    },
    [payloadItems]
  );

  // Re-price the offer whenever the code or the cart changes (the server decides).
  useEffect(() => {
    if (!coupon) {
      setResult(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      evaluate(coupon.code)
        .then((r) => !cancelled && setResult(r))
        .catch(() => undefined);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [coupon, evaluate]);

  const applyCoupon = useCallback(
    async (code: string) => {
      setIsApplying(true);
      setError(null);
      try {
        const data = await evaluate(code);
        if (!data.valid) {
          setError(data.message ?? "Could not apply this coupon.");
          return;
        }
        setCoupon({ code: data.code ?? code.trim().toUpperCase() });
        setResult(data);
      } catch {
        setError("Could not apply this coupon. Please try again.");
      } finally {
        setIsApplying(false);
      }
    },
    [evaluate]
  );

  const removeCoupon = useCallback(() => {
    setCoupon(null);
    setResult(null);
    setError(null);
  }, []);

  const value: CouponContextValue = {
    coupon,
    label: result?.valid ? result.label ?? null : null,
    discountAmount: result?.valid ? result.discountAmount : 0,
    freeItem: result?.valid ? result.freeItem ?? null : null,
    inactiveReason: result && !result.valid ? result.message ?? "This coupon doesn't apply to your cart." : null,
    isApplying,
    error,
    applyCoupon,
    removeCoupon,
  };

  return <CouponContext.Provider value={value}>{children}</CouponContext.Provider>;
}

export function useCoupon(): CouponContextValue {
  const ctx = useContext(CouponContext);
  if (!ctx) {
    throw new Error("useCoupon must be used within a CouponProvider");
  }
  return ctx;
}
