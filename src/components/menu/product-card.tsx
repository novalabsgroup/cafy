"use client";

import { SmartImage } from "@/components/ui/smart-image";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { cn } from "@/components/ui/cn";
import { useProductSheet } from "@/lib/ui-store";
import type { PublicProduct } from "@/lib/data/public";
import { AddButton } from "./add-button";

/**
 * Phone: a compact row (text, then photo) so more of the menu fits on screen.
 * sm+: a vertical card with a larger photo. The whole card opens the detail
 * sheet; the add button is a separate control layered above it.
 */
export function ProductCard({
  product,
  currency,
  layout = "responsive",
  priority,
}: {
  product: PublicProduct;
  currency: string;
  layout?: "responsive" | "vertical";
  priority?: boolean;
}) {
  const show = useProductSheet((s) => s.show);
  const vertical = layout === "vertical";

  return (
    <article
      className={cn(
        "group relative flex h-full overflow-hidden rounded-[var(--radius-card)] bg-surface shadow-[var(--shadow-soft)] ring-1 ring-line/60",
        "transition-shadow duration-300 hover:shadow-[var(--shadow-lift)]",
        vertical ? "flex-col" : "flex-row-reverse items-stretch sm:flex-col",
        !product.is_available && "opacity-80",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-surface-2",
          vertical ? "aspect-[4/3] w-full" : "m-3 size-28 self-center rounded-2xl sm:m-0 sm:aspect-[4/3] sm:size-auto sm:w-full sm:rounded-none",
        )}
      >
        <SmartImage
          src={product.image_path}
          alt={product.name}
          fill
          priority={priority}
          sizes={vertical ? "(min-width: 1024px) 320px, 75vw" : "(min-width: 1024px) 320px, (min-width: 640px) 45vw, 112px"}
          className="transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
        />
        <div className="absolute top-2 start-2 flex flex-col items-start gap-1">
          {product.is_featured ? <Badge className="bg-surface/90 backdrop-blur">مميز</Badge> : null}
          {!product.is_available ? (
            <Badge tone="muted" className="bg-surface/90 backdrop-blur">
              غير متوفر
            </Badge>
          ) : null}
        </div>
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col p-4", !vertical && "py-4 pe-1 ps-4 sm:p-4")}>
        <h3 className="font-semibold leading-snug text-ink">
          <button
            type="button"
            onClick={() => show(product)}
            className="text-start after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-[var(--radius-card)] focus-visible:after:outline-2 focus-visible:after:outline-accent"
          >
            {product.name}
          </button>
        </h3>
        {product.short_description ? (
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-2">{product.short_description}</p>
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <Price product={product} currency={currency} />
          <AddButton product={product} available={product.is_available} className="relative z-10" />
        </div>
      </div>
    </article>
  );
}
