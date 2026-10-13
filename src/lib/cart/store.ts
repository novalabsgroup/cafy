"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { lineKey, normalizeNote, type PricedLine } from "@/lib/cart/pricing";
import { MAX_CART_LINES, MAX_QUANTITY } from "@/lib/validation/schemas";

// The cart lives only in this browser (localStorage). Prices stored here are
// what the guest saw, used for display and to detect changes; the server
// re-prices everything before a summary is shown.

export type CartLine = {
  key: string;
  productId: string;
  name: string;
  imagePath: string | null;
  unitPriceMinor: number;
  originalUnitPriceMinor: number;
  quantity: number;
  note: string;
};

export type AddableProduct = {
  id: string;
  name: string;
  image_path: string | null;
  price_minor: number;
  sale_price_minor: number | null;
};

type CartState = {
  lines: CartLine[];
  tableNumber: string;
  orderNote: string;
  hydrated: boolean;
  open: boolean;
  /** Increments on every add, so the badge can play a short bump. */
  addCount: number;

  add: (product: AddableProduct, quantity: number, note?: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  setNote: (key: string, note: string) => void;
  remove: (key: string) => void;
  setTableNumber: (value: string) => void;
  setOrderNote: (value: string) => void;
  replaceWithServerLines: (lines: PricedLine[]) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
};

function mergeInto(lines: CartLine[], incoming: CartLine): CartLine[] {
  const existing = lines.find((l) => l.key === incoming.key);
  if (existing) {
    return lines.map((l) =>
      l.key === incoming.key ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + incoming.quantity) } : l,
    );
  }
  if (lines.length >= MAX_CART_LINES) return lines;
  return [...lines, incoming];
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      tableNumber: "",
      orderNote: "",
      hydrated: false,
      open: false,
      addCount: 0,

      add: (product, quantity, note = "") =>
        set((state) => {
          const cleanNote = normalizeNote(note).slice(0, 140);
          const line: CartLine = {
            key: lineKey(product.id, cleanNote),
            productId: product.id,
            name: product.name,
            imagePath: product.image_path,
            unitPriceMinor: product.sale_price_minor ?? product.price_minor,
            originalUnitPriceMinor: product.price_minor,
            quantity: Math.max(1, Math.min(MAX_QUANTITY, Math.floor(quantity))),
            note: cleanNote,
          };
          return { lines: mergeInto(state.lines, line), addCount: state.addCount + 1 };
        }),

      setQuantity: (key, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((l) => l.key !== key)
              : state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l)),
        })),

      // Editing a note can make two lines identical, in which case they merge.
      setNote: (key, note) =>
        set((state) => {
          const line = state.lines.find((l) => l.key === key);
          if (!line) return state;
          const cleanNote = normalizeNote(note).slice(0, 140);
          const updated = { ...line, note: cleanNote, key: lineKey(line.productId, cleanNote) };
          if (updated.key === key) return { lines: state.lines.map((l) => (l.key === key ? updated : l)) };
          return { lines: mergeInto(state.lines.filter((l) => l.key !== key), updated) };
        }),

      remove: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
      setTableNumber: (value) => set({ tableNumber: value.slice(0, 12) }),
      setOrderNote: (value) => set({ orderNote: value.slice(0, 300) }),

      replaceWithServerLines: (lines) =>
        set({
          lines: lines.map((l) => ({
            key: l.key,
            productId: l.productId,
            name: l.name,
            imagePath: l.imagePath,
            unitPriceMinor: l.unitPriceMinor,
            originalUnitPriceMinor: l.originalUnitPriceMinor,
            quantity: l.quantity,
            note: l.note,
          })),
        }),

      clear: () => set({ lines: [], orderNote: "", tableNumber: "" }),
      setOpen: (open) => set({ open }),
    }),
    {
      name: "cafy-cart-v1",
      storage: createJSONStorage(() => localStorage),
      // Rehydrated manually after mount to keep server and client HTML identical.
      skipHydration: true,
      partialize: (s) => ({ lines: s.lines, tableNumber: s.tableNumber, orderNote: s.orderNote }),
      // localStorage is user-editable: keep only well-formed lines.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<CartState>;
        const lines = Array.isArray(p.lines)
          ? p.lines
              .filter(
                (l): l is CartLine =>
                  typeof l?.productId === "string" &&
                  typeof l.name === "string" &&
                  Number.isInteger(l.quantity) &&
                  l.quantity > 0 &&
                  Number.isInteger(l.unitPriceMinor) &&
                  Number.isInteger(l.originalUnitPriceMinor),
              )
              .slice(0, MAX_CART_LINES)
              .map((l) => {
                const note = typeof l.note === "string" ? normalizeNote(l.note).slice(0, 140) : "";
                return { ...l, note, key: lineKey(l.productId, note), quantity: Math.min(MAX_QUANTITY, l.quantity) };
              })
          : [];
        return {
          ...current,
          lines,
          tableNumber: typeof p.tableNumber === "string" ? p.tableNumber.slice(0, 12) : "",
          orderNote: typeof p.orderNote === "string" ? p.orderNote.slice(0, 300) : "",
        };
      },
      onRehydrateStorage: () => () => {
        useCart.setState({ hydrated: true });
      },
    },
  ),
);

export function cartCount(lines: CartLine[]) {
  return lines.reduce((s, l) => s + l.quantity, 0);
}

export function cartTotal(lines: CartLine[]) {
  return lines.reduce((s, l) => s + l.unitPriceMinor * l.quantity, 0);
}

export function cartRequestFrom(state: Pick<CartState, "lines" | "tableNumber" | "orderNote">) {
  return {
    items: state.lines.map((l) => ({
      productId: l.productId,
      quantity: l.quantity,
      note: l.note,
      seenUnitPriceMinor: l.unitPriceMinor,
    })),
    tableNumber: state.tableNumber,
    orderNote: state.orderNote,
  };
}
