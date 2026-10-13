import { formatMoney, hasDiscount, type PricedProduct } from "@/lib/money";
import { cn } from "./cn";

export function Price({
  product,
  currency,
  className,
  size = "md",
}: {
  product: PricedProduct;
  currency: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const discounted = hasDiscount(product);
  const current = product.sale_price_minor ?? product.price_minor;
  return (
    <span className={cn("inline-flex items-baseline gap-2 tabular-nums", className)}>
      <span
        className={cn(
          "font-semibold text-accent",
          size === "sm" && "text-sm",
          size === "md" && "text-base",
          size === "lg" && "text-xl",
        )}
      >
        {formatMoney(current, currency)}
      </span>
      {discounted ? (
        <s className={cn("text-ink-2 decoration-1", size === "lg" ? "text-sm" : "text-xs")}>
          <span className="sr-only">بدلاً من </span>
          {formatMoney(product.price_minor, currency)}
        </s>
      ) : null}
    </span>
  );
}
