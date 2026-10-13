"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bag } from "@phosphor-icons/react";
import { cartCount, cartTotal, useCart } from "@/lib/cart/store";
import { formatMoney } from "@/lib/money";

// Phone-only shortcut to the cart. It sits above the home indicator
// (safe-area inset) and the layout reserves space for it so it never hides
// the last row of content.
export function MobileCartBar({ currency }: { currency: string }) {
  const pathname = usePathname();
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const setOpen = useCart((s) => s.setOpen);
  const count = cartCount(lines);
  const visible = hydrated && count > 0 && pathname !== "/order";

  return (
    <>
      {visible ? <div aria-hidden className="h-24 lg:hidden" /> : null}
      <AnimatePresence>
        {visible ? (
          <motion.div
            key="bar"
            className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden print:hidden"
            initial={{ opacity: 0, transform: "translateY(110%)" }}
            animate={{ opacity: 1, transform: "translateY(0%)" }}
            exit={{ opacity: 0, transform: "translateY(110%)", transition: { duration: 0.2 } }}
            transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
          >
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="pressable mx-auto flex h-14 w-full max-w-md items-center gap-3 rounded-full bg-primary ps-2 pe-5 text-primary-ink shadow-[var(--shadow-lift)]"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-ink/12">
                <Bag weight="fill" className="size-5" />
              </span>
              <span className="font-semibold">عرض السلة</span>
              <span className="text-sm opacity-80 tabular-nums">
                {count} {count === 1 ? "قطعة" : "قطع"}
              </span>
              <span className="ms-auto font-semibold tabular-nums">{formatMoney(cartTotal(lines), currency)}</span>
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
