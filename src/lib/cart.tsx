import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type CartItem = {
  productId: string;
  variantId: string | null;
  slug: string;
  name_en: string;
  name_ar: string;
  variant_en?: string | undefined;
  variant_ar?: string | undefined;
  image?: string | undefined;
  quantity: number;
};
type Ctx = {
  items: CartItem[];
  add: (i: CartItem) => void;
  setQty: (pid: string, vid: string | null, q: number) => void;
  remove: (pid: string, vid: string | null) => void;
  clear: () => void;
  count: number;
};
const CartCtx = createContext<Ctx | null>(null);
const KEY = "enduro-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);
  const same = (a: CartItem, pid: string, vid: string | null) =>
    a.productId === pid && a.variantId === vid;
  const add = (i: CartItem) =>
    setItems((p) => {
      const ex = p.find((x) => same(x, i.productId, i.variantId));
      return ex
        ? p.map((x) => (x === ex ? { ...x, quantity: Math.min(20, x.quantity + i.quantity) } : x))
        : [...p, i];
    });
  const setQty = (pid: string, vid: string | null, q: number) =>
    setItems((p) =>
      p.map((x) => (same(x, pid, vid) ? { ...x, quantity: Math.max(1, Math.min(20, q)) } : x)),
    );
  const remove = (pid: string, vid: string | null) =>
    setItems((p) => p.filter((x) => !same(x, pid, vid)));
  return (
    <CartCtx.Provider
      value={{
        items,
        add,
        setQty,
        remove,
        clear: () => setItems([]),
        count: items.reduce((s, i) => s + i.quantity, 0),
      }}
    >
      {children}
    </CartCtx.Provider>
  );
}
export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("no cart");
  return c;
}
