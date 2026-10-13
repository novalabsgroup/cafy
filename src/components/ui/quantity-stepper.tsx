"use client";

import { Minus, Plus, Trash } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "./cn";

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 50,
  size = "md",
  removable = false,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  /** At the minimum, the minus button becomes a remove button (value 0). */
  removable?: boolean;
  label: string;
}) {
  const atMin = value <= min;
  const showTrash = removable && atMin;
  const btn = cn(
    "pressable inline-flex items-center justify-center rounded-full text-ink hover:bg-surface disabled:opacity-35",
    size === "sm" ? "size-9" : "size-11",
  );

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex items-center rounded-full bg-surface-2 p-1", size === "sm" ? "gap-0.5" : "gap-1")}
    >
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="زيادة الكمية"
      >
        <Plus weight="bold" className="size-4" />
      </button>
      <span
        className={cn(
          "relative inline-flex justify-center overflow-hidden text-center font-semibold tabular-nums",
          size === "sm" ? "w-6 text-sm" : "w-8 text-base",
        )}
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, transform: "translateY(40%)" }}
            animate={{ opacity: 1, transform: "translateY(0%)" }}
            exit={{ opacity: 0, transform: "translateY(-40%)" }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(showTrash ? 0 : value - 1)}
        disabled={!removable && atMin}
        aria-label={showTrash ? "حذف" : "إنقاص الكمية"}
      >
        {showTrash ? <Trash className="size-4" /> : <Minus weight="bold" className="size-4" />}
      </button>
    </div>
  );
}
