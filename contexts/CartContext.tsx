"use client";

import { createContext, useContext, useEffect, useReducer, useCallback } from "react";

// ── Types ────────────────────────────────────────────────────────────────────

export interface CartLineItem {
  id: string;          // unique line id
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string; // e.g. "紅色 · M"
  imageUrl: string | null;
  priceCents: number;
  quantity: number;
}

interface CartState {
  items: CartLineItem[];
  couponCode: string;
  discountCents: number;
  isOpen: boolean;
}

type CartAction =
  | { type: "ADD"; item: Omit<CartLineItem, "id"> }
  | { type: "REMOVE"; id: string }
  | { type: "UPDATE_QTY"; id: string; quantity: number }
  | { type: "SET_COUPON"; code: string; discountCents: number }
  | { type: "CLEAR_COUPON" }
  | { type: "OPEN_DRAWER" }
  | { type: "CLOSE_DRAWER" }
  | { type: "CLEAR" }
  | { type: "LOAD"; items: CartLineItem[] };

// ── Reducer ──────────────────────────────────────────────────────────────────

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD": {
      const existing = state.items.find(
        (i) => i.variantId === action.item.variantId
      );
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.variantId === action.item.variantId
              ? { ...i, quantity: i.quantity + action.item.quantity }
              : i
          )
        };
      }
      return {
        ...state,
        items: [
          ...state.items,
          { ...action.item, id: `${action.item.variantId}-${Date.now()}` }
        ]
      };
    }
    case "REMOVE":
      return { ...state, items: state.items.filter((i) => i.id !== action.id) };
    case "UPDATE_QTY":
      if (action.quantity <= 0)
        return { ...state, items: state.items.filter((i) => i.id !== action.id) };
      return {
        ...state,
        items: state.items.map((i) =>
          i.id === action.id ? { ...i, quantity: action.quantity } : i
        )
      };
    case "SET_COUPON":
      return { ...state, couponCode: action.code, discountCents: action.discountCents };
    case "CLEAR_COUPON":
      return { ...state, couponCode: "", discountCents: 0 };
    case "OPEN_DRAWER":
      return { ...state, isOpen: true };
    case "CLOSE_DRAWER":
      return { ...state, isOpen: false };
    case "CLEAR":
      return { ...state, items: [], couponCode: "", discountCents: 0 };
    case "LOAD":
      return { ...state, items: action.items };
    default:
      return state;
  }
}

const STORAGE_KEY = "maison_cart";

const initialState: CartState = {
  items: [],
  couponCode: "",
  discountCents: 0,
  isOpen: false
};

// ── Context ──────────────────────────────────────────────────────────────────

interface CartContextValue extends CartState {
  addItem: (item: Omit<CartLineItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQty: (id: string, quantity: number) => void;
  openCart: () => void;
  closeCart: () => void;
  clearCart: () => void;
  subtotalCents: number;
  totalCents: number;
  itemCount: number;
  freeShippingThresholdCents: number;
  remainingForFreeShippingCents: number;
}

const CartContext = createContext<CartContextValue | null>(null);

const FREE_SHIPPING_THRESHOLD = 150000; // NT$1500 in cents

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialState);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const items: CartLineItem[] = JSON.parse(raw);
        if (Array.isArray(items)) dispatch({ type: "LOAD", items });
      }
    } catch {
      // ignore corrupt storage
    }
  }, []);

  // Persist to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // ignore storage errors
    }
  }, [state.items]);

  const subtotalCents = state.items.reduce(
    (sum, i) => sum + i.priceCents * i.quantity,
    0
  );
  const totalCents = Math.max(0, subtotalCents - state.discountCents);
  const itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
  const remainingForFreeShippingCents = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotalCents);

  const addItem = useCallback((item: Omit<CartLineItem, "id">) => {
    dispatch({ type: "ADD", item });
    dispatch({ type: "OPEN_DRAWER" });
  }, []);
  const removeItem = useCallback((id: string) => dispatch({ type: "REMOVE", id }), []);
  const updateQty = useCallback((id: string, quantity: number) => dispatch({ type: "UPDATE_QTY", id, quantity }), []);
  const openCart = useCallback(() => dispatch({ type: "OPEN_DRAWER" }), []);
  const closeCart = useCallback(() => dispatch({ type: "CLOSE_DRAWER" }), []);
  const clearCart = useCallback(() => dispatch({ type: "CLEAR" }), []);

  return (
    <CartContext.Provider
      value={{
        ...state,
        addItem,
        removeItem,
        updateQty,
        openCart,
        closeCart,
        clearCart,
        subtotalCents,
        totalCents,
        itemCount,
        freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD,
        remainingForFreeShippingCents
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

export function formatPrice(cents: number, currency = "TWD") {
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(cents);
}
