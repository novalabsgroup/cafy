"use client";

import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useEffect, useRef } from "react";
import { Bag } from "@phosphor-icons/react";
import { cartCount, useCart } from "@/lib/cart/store";
import { cn } from "@/components/ui/cn";

export function CartButton({ tone = "default" }: { tone?: "default" | "light" }) {
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const addCount = useCart((s) => s.addCount);
  const setOpen = useCart((s) => s.setOpen);
  const count = hydrated ? cartCount(lines) : 0;
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const lastAdd = useRef(addCount);

  // A short bump acknowledges every add, even when the number doesn't change width.
  useEffect(() => {
    if (addCount === lastAdd.current || !scope.current) return;
    lastAdd.current = addCount;
    animate(scope.current, { transform: ["scale(1)", "scale(1.18)", "scale(1)"] }, { duration: 0.32, ease: [0.23, 1, 0.32, 1] });
  }, [addCount, animate, scope]);

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={count ? `السلة، ${count} قطع` : "السلة فارغة"}
      className={cn(
        "pressable relative inline-flex size-11 items-center justify-center rounded-full",
        tone === "light" ? "hover:bg-cream/10" : "hover:bg-surface-2",
      )}
    >
      <span ref={scope} className="inline-flex">
        <Bag weight={count ? "fill" : "regular"} className="size-[22px]" />
      </span>
      <AnimatePresence>
        {count > 0 ? (
          <motion.span
            key="badge"
            initial={{ opacity: 0, transform: "scale(0.6)" }}
            animate={{ opacity: 1, transform: "scale(1)" }}
            exit={{ opacity: 0, transform: "scale(0.6)" }}
            transition={{ type: "spring", duration: 0.35, bounce: 0.25 }}
            className="absolute -top-0.5 -end-0.5 inline-flex h-5 min-w-5 items-center justify-center overflow-hidden rounded-full bg-accent px-1 text-[11px] font-bold text-surface tabular-nums"
            aria-hidden
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={count}
                initial={{ opacity: 0, transform: "translateY(60%)" }}
                animate={{ opacity: 1, transform: "translateY(0%)" }}
                exit={{ opacity: 0, transform: "translateY(-60%)" }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              >
                {count}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </button>
  );
}
