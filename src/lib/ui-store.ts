"use client";

import { create } from "zustand";
import type { PublicProduct } from "@/lib/data/public";

// Which product's detail sheet is open. Shared so the home page's featured
// strip and the menu open the same sheet.
type ProductSheetState = {
  product: PublicProduct | null;
  open: boolean;
  /** Changes on every show(), so the sheet can reset its form. */
  openedAt: number;
  show: (product: PublicProduct) => void;
  setOpen: (open: boolean) => void;
};

export const useProductSheet = create<ProductSheetState>((set) => ({
  product: null,
  open: false,
  openedAt: 0,
  show: (product) => set((s) => ({ product, open: true, openedAt: s.openedAt + 1 })),
  setOpen: (open) => set({ open }),
}));
