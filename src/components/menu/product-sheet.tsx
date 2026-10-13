"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { SmartImage } from "@/components/ui/smart-image";
import { useProductSheet } from "@/lib/ui-store";
import { useCart } from "@/lib/cart/store";
import { formatMoney } from "@/lib/money";
import { MAX_QUANTITY } from "@/lib/validation/schemas";

export function ProductSheet({ currency }: { currency: string }) {
  const product = useProductSheet((s) => s.product);
  const open = useProductSheet((s) => s.open);
  const setOpen = useProductSheet((s) => s.setOpen);
  const add = useCart((s) => s.add);
  const setCartOpen = useCart((s) => s.setOpen);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const noteId = useId();

  // Fresh quantity and note every time a product is opened.
  const openedAt = useProductSheet((s) => s.openedAt);
  const [seen, setSeen] = useState(openedAt);
  if (seen !== openedAt) {
    setSeen(openedAt);
    setQuantity(1);
    setNote("");
  }

  if (!product) return null;
  const unit = product.sale_price_minor ?? product.price_minor;

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title={product.name}
      description={product.short_description ?? undefined}
      media={
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-2 sm:aspect-[16/10]">
          <SmartImage src={product.image_path} alt={product.name} fill sizes="(min-width: 640px) 576px, 100vw" priority />
        </div>
      }
      footer={
        <div className="flex items-center gap-3 pb-1">
          <QuantityStepper
            value={quantity}
            max={MAX_QUANTITY}
            onChange={setQuantity}
            label="الكمية"
          />
          <Button
            size="lg"
            className="flex-1"
            disabled={!product.is_available}
            onClick={() => {
              add(product, quantity, note);
              setOpen(false);
              toast.success(`أُضيف ${product.name} إلى السلة`, {
                action: { label: "عرض السلة", onClick: () => setCartOpen(true) },
                duration: 3000,
              });
            }}
          >
            {product.is_available ? (
              <>
                أضف إلى السلة
                <span className="opacity-75 tabular-nums">{formatMoney(unit * quantity, currency)}</span>
              </>
            ) : (
              "غير متوفر حالياً"
            )}
          </Button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Price product={product} currency={currency} size="lg" />
        {product.is_featured ? <Badge>مميز</Badge> : null}
        {!product.is_available ? <Badge tone="muted">غير متوفر</Badge> : null}
      </div>

      {product.description ? (
        <p className="mt-4 leading-relaxed whitespace-pre-line text-ink-2">{product.description}</p>
      ) : null}

      {product.is_available ? (
        <div className="mt-6 grid gap-1.5">
          <label htmlFor={noteId} className="text-sm font-medium">
            ملاحظات <span className="font-normal text-ink-2">(اختياري)</span>
          </label>
          <textarea
            id={noteId}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={140}
            rows={2}
            placeholder="مثال: بدون سكر، حليب شوفان"
            className="w-full resize-none rounded-[var(--radius-field)] border border-line bg-bg px-3.5 py-2.5 text-ink placeholder:text-ink-2/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
        </div>
      ) : (
        <p className="mt-6 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-ink-2">
          هذا المنتج غير متوفر حالياً. يمكنك سؤال الموظف عن البدائل.
        </p>
      )}
    </Sheet>
  );
}
