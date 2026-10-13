"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Plus } from "@phosphor-icons/react";
import { useCart, type AddableProduct } from "@/lib/cart/store";
import { cn } from "@/components/ui/cn";

/** One-tap add with a brief check-mark confirmation. */
export function AddButton({
  product,
  available,
  className,
}: {
  product: AddableProduct;
  available: boolean;
  className?: string;
}) {
  const add = useCart((s) => s.add);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      disabled={!available}
      onClick={(e) => {
        e.stopPropagation();
        add(product, 1);
        setDone(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(false), 1200);
      }}
      aria-label={available ? `أضف ${product.name} إلى السلة` : `${product.name} غير متوفر`}
      className={cn(
        "pressable relative inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full",
        "bg-primary text-primary-ink shadow-[var(--shadow-soft)] disabled:bg-surface-2 disabled:text-ink-2 disabled:shadow-none",
        className,
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={done ? "done" : "add"}
          initial={{ opacity: 0, transform: "scale(0.6)", filter: "blur(2px)" }}
          animate={{ opacity: 1, transform: "scale(1)", filter: "blur(0px)" }}
          exit={{ opacity: 0, transform: "scale(0.6)", filter: "blur(2px)" }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="inline-flex"
        >
          {done ? <Check weight="bold" className="size-5" /> : <Plus weight="bold" className="size-5" />}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only" aria-live="polite">
        {done ? "أُضيف إلى السلة" : ""}
      </span>
    </button>
  );
}
