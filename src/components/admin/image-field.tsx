"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ImageSquare, ArrowsClockwise, Trash, UploadSimple } from "@phosphor-icons/react";
import { SmartImage } from "@/components/ui/smart-image";
import { Spinner } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { ACCEPTED_TYPES, discardUpload, uploadImage, UploadError, type UploadFolder } from "@/lib/upload";
import { isStoragePath } from "@/lib/media";

type Aspect = "square" | "wide" | "portrait" | "logo";

const aspectClass: Record<Aspect, string> = {
  square: "aspect-square",
  wide: "aspect-[16/9]",
  portrait: "aspect-[4/5]",
  logo: "aspect-square max-w-40",
};

/**
 * Shows a local preview immediately, uploads in the background, and only
 * hands the new path to the form when the upload succeeded. Nothing is
 * deleted here except uploads that were replaced before ever being saved;
 * the server removes old saved files after a successful save.
 */
export function ImageField({
  label,
  value,
  committedValue,
  onChange,
  folder,
  maxSize = 1600,
  aspect = "wide",
  hint,
  error,
  optional = true,
  onBusyChange,
}: {
  label: string;
  value: string | null;
  /** The path currently saved in the database for this field. */
  committedValue: string | null;
  onChange: (path: string | null) => void;
  folder: UploadFolder;
  maxSize?: number;
  aspect?: Aspect;
  hint?: string;
  error?: string;
  optional?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function discardIfUnsaved(path: string | null) {
    if (path && path !== committedValue && isStoragePath(path)) void discardUpload(path).catch(() => {});
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    const local = URL.createObjectURL(file);
    setPreview(local);
    setBusy(true);
    // Reported only when an upload starts or ends, never from an effect, so a
    // parent passing a new callback each render can't cause a render loop.
    onBusyChange?.(true);
    try {
      const path = await uploadImage(file, folder, maxSize);
      discardIfUnsaved(value);
      onChange(path);
    } catch (e) {
      setUploadError(e instanceof UploadError ? e.message : "تعذّر رفع الصورة.");
      setPreview(null);
    } finally {
      setBusy(false);
      onBusyChange?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const shown = preview ?? value;
  const message = uploadError ?? error;

  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium text-ink" id={`${inputId}-label`}>
        {label}
        {optional ? <span className="font-normal text-ink-2"> (اختياري)</span> : null}
      </span>
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-[var(--radius-card)] border border-dashed border-line bg-surface-2/60",
          aspectClass[aspect],
          aspect === "wide" && "max-w-xl",
          aspect === "portrait" && "max-w-xs",
          aspect === "square" && "max-w-xs",
        )}
      >
        {shown ? (
          preview ? (
            // Local blob preview; next/image can't optimise object URLs.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <SmartImage src={shown} alt="" fill sizes="480px" className={aspect === "logo" ? "object-contain" : undefined} />
          )
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink-2 hover:bg-surface-2"
          >
            <ImageSquare weight="duotone" className="size-9" />
            <span className="text-sm">اختر صورة</span>
          </button>
        )}
        {busy ? (
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-night/45 text-cream">
            <Spinner />
            <span className="text-sm font-medium">جارٍ الضغط والرفع…</span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="pressable inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-medium hover:bg-surface-2 disabled:opacity-50"
        >
          {shown ? <ArrowsClockwise className="size-4" /> : <UploadSimple className="size-4" />}
          {shown ? "استبدال" : "رفع صورة"}
        </button>
        {shown && !busy ? (
          <button
            type="button"
            onClick={() => {
              discardIfUnsaved(value);
              setPreview(null);
              onChange(null);
            }}
            className="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Trash className="size-4" />
            إزالة
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        aria-labelledby={`${inputId}-label`}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      <p className="text-xs text-ink-2">{hint ?? "JPG أو PNG أو WebP. نضغط الصورة تلقائياً قبل الرفع."}</p>
      {message ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {message}
        </p>
      ) : null}
    </div>
  );
}
