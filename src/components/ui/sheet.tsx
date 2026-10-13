"use client";

import type { ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Drawer } from "@base-ui/react/drawer";
import { X } from "@phosphor-icons/react";
import { useMediaQuery } from "./use-media-query";
import { cn } from "./cn";

// One component, three presentations:
//   phone           → bottom sheet, swipe down to dismiss
//   desktop "side"  → panel attached to the inline-end edge (left in RTL)
//   desktop "center"→ centred modal
// Base UI handles focus trapping, Escape, scroll locking and returning focus
// to whatever opened the sheet.

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  hideTitle?: boolean;
  variant?: "side" | "center";
  children: ReactNode;
  footer?: ReactNode;
  /** Optional media rendered edge-to-edge above the header (product photo). */
  media?: ReactNode;
  className?: string;
};

const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";

function CloseButton({ Close, onMedia }: { Close: React.ElementType; onMedia?: boolean }) {
  return (
    <Close
      aria-label="إغلاق"
      className={cn(
        "pressable absolute top-3 end-3 z-10 inline-flex size-10 items-center justify-center rounded-full",
        onMedia ? "bg-night/55 text-cream backdrop-blur-md hover:bg-night/70" : "bg-surface-2 text-ink hover:bg-line",
      )}
    >
      <X weight="bold" className="size-4" />
    </Close>
  );
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  hideTitle,
  variant = "center",
  children,
  footer,
  media,
  className,
}: SheetProps) {
  const isDesktop = useMediaQuery("(min-width: 640px)");

  const header = (Parts: typeof Dialog | typeof Drawer) => (
    <div className={cn("shrink-0 px-5 pt-5 sm:px-6", hideTitle && "sr-only")}>
      <Parts.Title className="font-display text-xl leading-snug text-ink">{title}</Parts.Title>
      {description ? <Parts.Description className="mt-1 text-sm text-ink-2">{description}</Parts.Description> : null}
    </div>
  );

  if (isDesktop && variant === "center") {
    return (
      <Dialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn(
              "fixed inset-0 z-40 bg-night/45 backdrop-blur-[2px] transition-opacity duration-200",
              "data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-150",
            )}
          />
          <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-6">
            <Dialog.Popup
              className={cn(
                "relative flex max-h-[min(88dvh,820px)] w-full max-w-xl flex-col overflow-hidden rounded-[var(--radius-card)] bg-surface text-ink shadow-[var(--shadow-lift)] outline-none",
                "transition-[opacity,transform] duration-220",
                EASE,
                "data-starting-style:scale-[0.96] data-starting-style:opacity-0",
                "data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-ending-style:duration-150",
                className,
              )}
            >
              <CloseButton Close={Dialog.Close} onMedia={Boolean(media)} />
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {media}
                {header(Dialog)}
                <div className="px-5 pt-4 pb-5 sm:px-6">{children}</div>
              </div>
              {footer ? <div className="shrink-0 border-t border-line bg-surface px-6 py-4">{footer}</div> : null}
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  const side = isDesktop && variant === "side";

  return (
    <Drawer.Root open={open} onOpenChange={(next) => onOpenChange(next)} swipeDirection={side ? "left" : "down"}>
      <Drawer.Portal>
        <Drawer.Backdrop
          className={cn(
            "fixed inset-0 z-40 min-h-dvh bg-night [--backdrop-opacity:0.45]",
            "opacity-[calc(var(--backdrop-opacity)*(1-var(--drawer-swipe-progress)))]",
            "transition-opacity duration-[400ms] data-swiping:duration-0",
            EASE,
            "data-starting-style:opacity-0 data-ending-style:opacity-0",
            "data-ending-style:duration-[calc(var(--drawer-swipe-strength)*350ms)]",
          )}
        />
        <Drawer.Viewport
          className={cn("fixed inset-0 z-50 flex", side ? "items-stretch justify-end" : "items-end justify-center")}
        >
          <Drawer.Popup
            className={cn(
              "relative flex flex-col bg-surface text-ink outline-none shadow-[var(--shadow-lift)]",
              "transition-transform duration-[400ms] data-swiping:duration-0 data-swiping:select-none",
              EASE,
              "data-ending-style:duration-[calc(var(--drawer-swipe-strength)*350ms)]",
              side
                ? cn(
                    "h-full w-[420px] max-w-[calc(100vw-3rem)] border-e border-line",
                    "[transform:translateX(var(--drawer-swipe-movement-x))]",
                    "data-starting-style:[transform:translateX(-100%)] data-ending-style:[transform:translateX(-100%)]",
                  )
                : cn(
                    "max-h-[92dvh] w-full overflow-hidden rounded-t-[var(--radius-card)] sm:max-w-xl",
                    "[transform:translateY(var(--drawer-swipe-movement-y))]",
                    "data-starting-style:[transform:translateY(100%)] data-ending-style:[transform:translateY(100%)]",
                  ),
              className,
            )}
          >
            {!side ? (
              <div aria-hidden className="absolute top-2 left-1/2 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-line" />
            ) : null}
            <CloseButton Close={Drawer.Close} onMedia={Boolean(media)} />
            <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {media}
              {header(Drawer)}
              <div className="px-5 pt-4 pb-5 sm:px-6">{children}</div>
            </Drawer.Content>
            {footer ? (
              <div className="safe-bottom shrink-0 border-t border-line bg-surface px-5 pt-3 sm:px-6">{footer}</div>
            ) : null}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
