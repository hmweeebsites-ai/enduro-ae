import { createContext } from "react";
import type { CartItem } from "./cart";

type CartValue = {
  items: CartItem[];
  add: (i: CartItem) => void;
  setQty: (pid: string, vid: string | null, q: number) => void;
  remove: (pid: string, vid: string | null) => void;
  clear: () => void;
  count: number;
};

// Keep context identity stable when React Refresh updates the cart provider.
export const CartCtx = createContext<CartValue | null>(null);
