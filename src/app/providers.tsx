"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Toaster } from "sonner";
import { useCart } from "@/lib/cart/store";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  return (
    // "user" honours prefers-reduced-motion: transforms are skipped, opacity stays.
    <DirectionProvider direction="rtl">
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        dir="rtl"
        position="top-center"
        offset={{ top: 16 }}
        mobileOffset={{ top: 12 }}
        toastOptions={{
          classNames: {
            toast:
              "!rounded-2xl !border !border-line !bg-surface !text-ink !shadow-[var(--shadow-lift)] !font-sans !gap-3",
            description: "!text-ink-2",
            success: "[&_[data-icon]]:!text-accent",
            error: "[&_[data-icon]]:!text-red-600",
          },
        }}
      />
    </MotionConfig>
    </DirectionProvider>
  );
}
