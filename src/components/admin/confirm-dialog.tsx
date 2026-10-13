"use client";

import type { ReactNode } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "تأكيد",
  tone = "danger",
  pending,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  pending?: boolean;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-40 bg-night/45 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center p-4">
          <AlertDialog.Popup className="w-full max-w-md rounded-[var(--radius-card)] bg-surface p-6 text-ink shadow-[var(--shadow-lift)] outline-none transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-ending-style:scale-[0.98] data-ending-style:opacity-0">
            <AlertDialog.Title className="font-display text-xl">{title}</AlertDialog.Title>
            {description ? (
              <AlertDialog.Description className="mt-2 leading-relaxed text-ink-2">{description}</AlertDialog.Description>
            ) : null}
            {children ? <div className="mt-4">{children}</div> : null}
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant={tone === "danger" ? "danger" : "primary"} loading={pending} onClick={onConfirm}>
                {confirmLabel}
              </Button>
              <AlertDialog.Close render={<Button variant="secondary" disabled={pending} />}>إلغاء</AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
