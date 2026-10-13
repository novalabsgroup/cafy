"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bag, NotePencil } from "@phosphor-icons/react";
import { Sheet } from "@/components/ui/sheet";
import { Button, buttonClasses } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { SmartImage } from "@/components/ui/smart-image";
import { cartCount, cartTotal, useCart, type CartLine } from "@/lib/cart/store";
import { formatMoney } from "@/lib/money";
import { MAX_QUANTITY } from "@/lib/validation/schemas";

const fieldClass =
  "w-full rounded-[var(--radius-field)] border border-line bg-bg px-3.5 py-2.5 text-ink placeholder:text-ink-2/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";

export function CartDrawer({ currency }: { currency: string }) {
  const router = useRouter();
  const open = useCart((s) => s.open);
  const setOpen = useCart((s) => s.setOpen);
  const lines = useCart((s) => s.lines);
  const tableNumber = useCart((s) => s.tableNumber);
  const orderNote = useCart((s) => s.orderNote);
  const setTableNumber = useCart((s) => s.setTableNumber);
  const setOrderNote = useCart((s) => s.setOrderNote);
  const count = cartCount(lines);
  const total = cartTotal(lines);
  const tableId = useId();
  const noteId = useId();

  const footer =
    lines.length > 0 ? (
      <div className="pb-1">
        <div className="flex items-baseline justify-between">
          <span className="text-ink-2">الإجمالي التقديري</span>
          <span className="text-xl font-semibold tabular-nums">{formatMoney(total, currency)}</span>
        </div>
        <p className="mt-1 text-xs text-ink-2">نتحقق من الأسعار والتوفر قبل عرض الملخص.</p>
        <Button
          size="lg"
          className="mt-3 w-full"
          onClick={() => {
            setOpen(false);
            router.push("/order");
          }}
        >
          عرض ملخص الطلب
        </Button>
      </div>
    ) : null;

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      variant="side"
      title="سلتك"
      description={count ? `${count} ${count === 1 ? "قطعة" : "قطع"}` : undefined}
      footer={footer}
    >
      {lines.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-surface-2 text-ink-2">
            <Bag weight="duotone" className="size-8" />
          </span>
          <p className="mt-4 font-display text-lg">السلة فارغة</p>
          <p className="mt-1 max-w-60 text-sm text-ink-2">أضف ما يعجبك من المنيو، وسنجهز لك ملخصاً تعرضه على الموظف.</p>
          <Link href="/menu" onClick={() => setOpen(false)} className={buttonClasses("primary", "md", "mt-6")}>
            تصفح المنيو
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <ul className="flex flex-col">
            <AnimatePresence initial={false}>
              {lines.map((line) => (
                <CartLineRow key={line.key} line={line} currency={currency} />
              ))}
            </AnimatePresence>
          </ul>

          <div className="grid gap-4 rounded-[var(--radius-card)] bg-surface-2/60 p-4">
            <div className="grid gap-1.5">
              <label htmlFor={tableId} className="text-sm font-medium">
                رقم الطاولة <span className="font-normal text-ink-2">(اختياري)</span>
              </label>
              <input
                id={tableId}
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                maxLength={12}
                inputMode="text"
                autoComplete="off"
                placeholder="مثال: 7"
                className={fieldClass}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor={noteId} className="text-sm font-medium">
                ملاحظة عامة للطلب <span className="font-normal text-ink-2">(اختياري)</span>
              </label>
              <textarea
                id={noteId}
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                maxLength={300}
                rows={2}
                placeholder="مثال: نفضل تقديم الحلويات مع القهوة"
                className={`${fieldClass} resize-none`}
              />
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function CartLineRow({ line, currency }: { line: CartLine; currency: string }) {
  const setQuantity = useCart((s) => s.setQuantity);
  const setNote = useCart((s) => s.setNote);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(line.note);
  const noteFieldId = useId();

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden border-b border-line/70 last:border-b-0"
    >
      <div className="flex gap-3 py-4">
        <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface-2">
          <SmartImage src={line.imagePath} alt="" fill sizes="64px" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="font-semibold leading-snug">{line.name}</p>
            <p className="shrink-0 font-semibold tabular-nums">{formatMoney(line.unitPriceMinor * line.quantity, currency)}</p>
          </div>
          <p className="mt-0.5 text-sm text-ink-2 tabular-nums">
            {formatMoney(line.unitPriceMinor, currency)} للقطعة
          </p>

          {editing ? (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setNote(line.key, draft);
                setEditing(false);
              }}
            >
              <label htmlFor={noteFieldId} className="sr-only">
                ملاحظة على {line.name}
              </label>
              <input
                id={noteFieldId}
                autoFocus
                value={draft}
                maxLength={140}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="مثال: بدون سكر"
                className={`${fieldClass} py-2`}
              />
              <Button type="submit" size="sm" variant="secondary" className="h-auto">
                حفظ
              </Button>
            </form>
          ) : line.note ? (
            <button
              type="button"
              onClick={() => {
                setDraft(line.note);
                setEditing(true);
              }}
              className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-start text-xs text-accent"
            >
              <NotePencil className="size-3.5 shrink-0" />
              <span className="truncate">{line.note}</span>
            </button>
          ) : null}

          <div className="mt-3 flex items-center justify-between gap-2">
            <QuantityStepper
              size="sm"
              value={line.quantity}
              max={MAX_QUANTITY}
              removable
              label={`كمية ${line.name}`}
              onChange={(q) => setQuantity(line.key, q)}
            />
            {!line.note && !editing ? (
              <button
                type="button"
                onClick={() => {
                  setDraft("");
                  setEditing(true);
                }}
                className="pressable inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink"
              >
                <NotePencil className="size-4" />
                ملاحظة
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </motion.li>
  );
}
