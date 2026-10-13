"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { ProductCard } from "@/components/menu/product-card";
import type { PublicProduct } from "@/lib/data/public";
import { cn } from "@/components/ui/cn";

// Native horizontal scrolling with snap points: touch dragging and momentum
// come from the browser, so it never fights the user's finger. Arrow buttons
// are added for mouse users.
export function FeaturedCarousel({ products, currency }: { products: PublicProduct[]; currency: string }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    // RTL: scrollLeft is 0 at the start and negative towards the end.
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    setEdges({ start: pos < 4, end: pos > max - 4 });
  }, []);

  useEffect(() => {
    measure();
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  function page(dir: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: -dir * el.clientWidth * 0.85, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <ul
        ref={trackRef}
        onScroll={measure}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8"
        aria-label="المنتجات المميزة"
      >
        {products.map((p, i) => (
          <li key={p.id} className="reveal w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%-2rem)/3)]">
            <ProductCard product={p} currency={currency} layout="vertical" priority={i === 0} />
          </li>
        ))}
      </ul>

      <div className="mt-4 hidden justify-end gap-2 sm:flex">
        <ArrowButton label="السابق" disabled={edges.start} onClick={() => page(-1)}>
          <CaretRight weight="bold" className="size-5" />
        </ArrowButton>
        <ArrowButton label="التالي" disabled={edges.end} onClick={() => page(1)}>
          <CaretLeft weight="bold" className="size-5" />
        </ArrowButton>
      </div>
    </div>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "pressable inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-surface-2",
        "disabled:opacity-35",
      )}
    >
      {children}
    </button>
  );
}
