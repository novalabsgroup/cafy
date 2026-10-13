"use client";

import { useCallback, useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { CaretLeft, CaretRight, X } from "@phosphor-icons/react";
import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/components/ui/cn";

type GalleryImage = { id: string; image_path: string; alt_text: string; caption: string | null };

// Masonry columns with a repeating rhythm of shapes: varied without ever
// leaving empty cells, whatever the number of images.
const SHAPES = ["aspect-[4/5]", "aspect-square", "aspect-[3/4]", "aspect-[4/3]", "aspect-square"];

export function Gallery({ images }: { images: GalleryImage[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState(1);
  const open = index !== null;

  const go = useCallback(
    (step: 1 | -1) => {
      setDirection(step);
      setIndex((i) => (i === null ? i : (i + step + images.length) % images.length));
    },
    [images.length],
  );

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      // RTL reading order: the next image is to the left.
      if (e.key === "ArrowLeft") go(1);
      if (e.key === "ArrowRight") go(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  function onDragEnd(_: unknown, info: PanInfo) {
    const swipe = info.offset.x;
    const fast = Math.abs(info.velocity.x) > 400;
    // RTL: the next image sits to the left, so dragging right brings it in.
    if (swipe > 60 || (fast && info.velocity.x > 0)) go(1);
    else if (swipe < -60 || (fast && info.velocity.x < 0)) go(-1);
  }

  const current = index !== null ? images[index] : null;

  return (
    <>
      <ul className="columns-2 gap-3 lg:columns-3 lg:gap-4">
        {images.map((img, i) => (
          <li key={img.id} className={cn("reveal mb-3 break-inside-avoid lg:mb-4", SHAPES[i % SHAPES.length])}>
            <button
              type="button"
              onClick={() => {
                setDirection(1);
                setIndex(i);
              }}
              className="group relative block size-full overflow-hidden rounded-[var(--radius-card)] bg-surface-2 focus-visible:outline-offset-4"
              aria-label={`عرض الصورة: ${img.alt_text}`}
            >
              <SmartImage
                src={img.image_path}
                alt={img.alt_text}
                fill
                sizes="(min-width: 1024px) 33vw, 50vw"
                className="transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog.Root open={open} onOpenChange={(next) => !next && setIndex(null)}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-40 bg-night/95 transition-opacity duration-250 data-starting-style:opacity-0 data-ending-style:opacity-0" />
          <Dialog.Popup
            aria-label="عارض الصور"
            className="fixed inset-0 z-50 flex flex-col text-cream outline-none transition-opacity duration-250 data-starting-style:opacity-0 data-ending-style:opacity-0"
          >
            <Dialog.Title className="sr-only">معرض الصور</Dialog.Title>
            <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <p className="text-sm text-cream/70 tabular-nums" aria-live="polite">
                {index !== null ? `${index + 1} من ${images.length}` : ""}
              </p>
              <Dialog.Close
                aria-label="إغلاق"
                className="pressable inline-flex size-11 items-center justify-center rounded-full bg-cream/10 hover:bg-cream/20"
              >
                <X weight="bold" className="size-5" />
              </Dialog.Close>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 sm:px-16">
              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                {current ? (
                  <motion.figure
                    key={current.id}
                    custom={direction}
                    variants={{
                      enter: (d: number) => ({ opacity: 0, transform: `translateX(${d * -40}px)` }),
                      center: { opacity: 1, transform: "translateX(0px)" },
                      exit: (d: number) => ({ opacity: 0, transform: `translateX(${d * 40}px)` }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
                    drag={images.length > 1 ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.35}
                    onDragEnd={onDragEnd}
                    className="relative flex size-full max-w-5xl cursor-grab flex-col items-center justify-center active:cursor-grabbing"
                  >
                    <div className="relative size-full max-h-[75dvh]">
                      <SmartImage
                        src={current.image_path}
                        alt={current.alt_text}
                        fill
                        sizes="100vw"
                        className="pointer-events-none object-contain"
                        fallbackClassName="bg-transparent"
                      />
                    </div>
                    {current.caption ? (
                      <figcaption className="mt-4 text-center text-cream/80">{current.caption}</figcaption>
                    ) : null}
                  </motion.figure>
                ) : null}
              </AnimatePresence>

              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label="الصورة السابقة"
                    className="pressable absolute top-1/2 right-3 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream/10 hover:bg-cream/20 sm:inline-flex"
                  >
                    <CaretRight weight="bold" className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label="الصورة التالية"
                    className="pressable absolute top-1/2 left-3 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream/10 hover:bg-cream/20 sm:inline-flex"
                  >
                    <CaretLeft weight="bold" className="size-5" />
                  </button>
                </>
              ) : null}
            </div>
            <div className="h-[max(1.5rem,env(safe-area-inset-bottom))]" />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
