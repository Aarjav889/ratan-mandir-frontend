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

export interface CartItem {
  productId: string;
  variantId: string | null;
  name: string;
  variantLabel: string | null;
  price: number;
  // Original (MRP) price, so the cart can show a struck-through comparison
  // next to the selling price — same convention as ProductCard. Optional
  // so carts saved before this field existed still load fine.
  mrp?: number | null;
  qty: number;
  // "Get Siddh product" (Pran Pratishtha) add-on; price already includes it.
  siddh?: boolean;
  image: string;
  slug: string;
}

interface CartContextValue {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  removeItem: (productId: string, variantId: string | null, siddh?: boolean) => void;
  updateQty: (productId: string, variantId: string | null, qty: number, siddh?: boolean) => void;
  clearCart: () => void;
  subtotal: number;
  itemCount: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const STORAGE_KEY = "ratan-mandir-cart";

export function lineKey(productId: string, variantId: string | null, siddh?: boolean) {
  return `${productId}::${variantId ?? "default"}${siddh ? "::siddh" : ""}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load cart from localStorage on mount (client-only).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch (err) {
      // Corrupt or inaccessible localStorage — start with an empty cart.
      console.warn("Could not read cart from localStorage", err);
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist cart to localStorage whenever it changes (after initial hydration).
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (err) {
      console.warn("Could not persist cart to localStorage", err);
    }
  }, [items, hydrated]);

  const addItem = useCallback((item: Omit<CartItem, "qty">, qty: number = 1) => {
    setItems((prev) => {
      const key = lineKey(item.productId, item.variantId, item.siddh);
      const existing = prev.find((line) => lineKey(line.productId, line.variantId, line.siddh) === key);
      if (existing) {
        return prev.map((line) =>
          lineKey(line.productId, line.variantId, line.siddh) === key
            ? { ...line, qty: line.qty + qty }
            : line
        );
      }
      return [...prev, { ...item, qty }];
    });
  }, []);

  const removeItem = useCallback((productId: string, variantId: string | null, siddh?: boolean) => {
    setItems((prev) =>
      prev.filter((line) => lineKey(line.productId, line.variantId, line.siddh) !== lineKey(productId, variantId, siddh))
    );
  }, []);

  const updateQty = useCallback((productId: string, variantId: string | null, qty: number, siddh?: boolean) => {
    setItems((prev) =>
      prev
        .map((line) =>
          lineKey(line.productId, line.variantId, line.siddh) === lineKey(productId, variantId, siddh)
            ? { ...line, qty: Math.max(1, qty) }
            : line
        )
        .filter((line) => line.qty > 0)
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const subtotal = useMemo(
    () => items.reduce((sum, line) => sum + line.price * line.qty, 0),
    [items]
  );

  const itemCount = useMemo(() => items.reduce((sum, line) => sum + line.qty, 0), [items]);

  const value: CartContextValue = {
    items,
    addItem,
    removeItem,
    updateQty,
    clearCart,
    subtotal,
    itemCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
