"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import { Archive, ArrowCounterClockwise, Coffee, MagnifyingGlass, PencilSimple, Plus, Star, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { CategoryRow, ProductRow } from "@/lib/database.types";
import { deleteProduct, reorderItems, updateProductFlags } from "@/lib/actions/admin/menu";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/components/ui/cn";
import { ConfirmDialog } from "./confirm-dialog";
import { inputClass, Select, SwitchControl } from "./fields";
import { SortableList } from "./sortable-list";
import { EmptyPanel } from "./empty-panel";

export type ProductFilters = {
  q: string;
  category: string;
  availability: "" | "available" | "unavailable";
  status: "" | "published" | "draft" | "archived";
  featured: boolean;
};

const STATUS_LABEL: Record<ProductRow["status"], string> = { published: "منشور", draft: "مسودة", archived: "مؤرشف" };

export function ProductsManager({
  products,
  categories,
  currency,
  initialFilters,
}: {
  products: ProductRow[];
  categories: CategoryRow[];
  currency: string;
  initialFilters: ProductFilters;
}) {
  const [filters, setFilters] = useState(initialFilters);
  const q = useDeferredValue(filters.q.trim().toLowerCase());
  const [deleting, setDeleting] = useState<ProductRow | null>(null);
  const [pendingDelete, startDelete] = useTransition();
  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  // Keep the URL in sync so filters survive a refresh and can be shared.
  useEffect(() => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.category) p.set("category", filters.category);
    if (filters.availability) p.set("availability", filters.availability);
    if (filters.status) p.set("status", filters.status);
    if (filters.featured) p.set("featured", "1");
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
  }, [filters]);

  const visible = products.filter((p) => {
    if (filters.category && p.category_id !== filters.category) return false;
    if (filters.availability === "available" && !p.is_available) return false;
    if (filters.availability === "unavailable" && p.is_available) return false;
    if (filters.status ? p.status !== filters.status : p.status === "archived") return false;
    if (filters.featured && !p.is_featured) return false;
    if (q && !`${p.name} ${p.short_description ?? ""}`.toLowerCase().includes(q)) return false;
    return true;
  });

  // Reordering only makes sense inside one category with nothing else hiding rows.
  const canReorder =
    Boolean(filters.category) && !filters.q && !filters.availability && !filters.status && !filters.featured;

  const row = (p: ProductRow) => (
    <ProductRowView
      product={p}
      currency={currency}
      categoryName={categoryName.get(p.category_id) ?? ""}
      onDelete={() => setDeleting(p)}
    />
  );

  return (
    <>
      <div className="mb-5 grid gap-3 rounded-[var(--radius-card)] bg-surface p-4 ring-1 ring-line/70 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2">
          <MagnifyingGlass aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-2" />
          <input
            type="search"
            aria-label="بحث بالاسم"
            placeholder="ابحث باسم المنتج…"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            className={cn(inputClass, "ps-11")}
          />
        </div>
        <Select aria-label="القسم" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
          <option value="">كل الأقسام</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="التوفر"
          value={filters.availability}
          onChange={(e) => setFilters({ ...filters, availability: e.target.value as ProductFilters["availability"] })}
        >
          <option value="">كل حالات التوفر</option>
          <option value="available">متوفر</option>
          <option value="unavailable">غير متوفر</option>
        </Select>
        <Select
          aria-label="حالة النشر"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as ProductFilters["status"] })}
        >
          <option value="">منشور ومسودة</option>
          <option value="published">منشور فقط</option>
          <option value="draft">المسودات</option>
          <option value="archived">الأرشيف</option>
        </Select>
        <label className="flex items-center gap-2 px-1 text-sm">
          <input
            type="checkbox"
            checked={filters.featured}
            onChange={(e) => setFilters({ ...filters, featured: e.target.checked })}
            className="size-4 accent-[var(--accent)]"
          />
          المميزة فقط
        </label>
      </div>

      {products.length === 0 ? (
        <EmptyPanel
          Icon={Coffee}
          title="لا توجد منتجات بعد"
          body={categories.length ? "أضف أول منتج إلى المنيو." : "أضف قسماً أولاً، ثم أضف المنتجات إليه."}
          action={
            <Link href={categories.length ? "/admin/products/new" : "/admin/categories?new=1"} className={buttonClasses()}>
              <Plus weight="bold" className="size-4" />
              {categories.length ? "منتج جديد" : "قسم جديد"}
            </Link>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyPanel Icon={MagnifyingGlass} title="لا توجد نتائج" body="لا توجد منتجات تطابق هذه الفلاتر." />
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-2">
            {visible.length} {visible.length === 1 ? "منتج" : "منتجات"}
            {!canReorder ? " · لتغيير الترتيب اختر قسماً واحداً دون فلاتر أخرى" : " · اسحب لتغيير الترتيب داخل القسم"}
          </p>
          {canReorder ? (
            <SortableList label="منتجات القسم" items={visible} onReorder={(ids) => reorderItems("products", ids)} renderItem={row} />
          ) : (
            <ul className="grid gap-2">
              {visible.map((p) => (
                <li key={p.id} className="rounded-2xl bg-surface p-2 ring-1 ring-line/70">
                  {row(p)}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`حذف «${deleting?.name ?? ""}» نهائياً؟`}
        description="سيختفي المنتج من المنيو ولا يمكن استعادته. إن أردت إخفاءه مؤقتاً فاستخدم الأرشفة بدلاً من الحذف."
        confirmLabel="حذف نهائي"
        pending={pendingDelete}
        onConfirm={() =>
          startDelete(async () => {
            if (!deleting) return;
            const r = await deleteProduct(deleting.id);
            if (r.ok) {
              toast.success("تم حذف المنتج");
              setDeleting(null);
            } else toast.error(r.error);
          })
        }
      />
    </>
  );
}

function ProductRowView({
  product,
  currency,
  categoryName,
  onDelete,
}: {
  product: ProductRow;
  currency: string;
  categoryName: string;
  onDelete: () => void;
}) {
  // Optimistic: the toggle flips at once and reverts by itself if saving fails.
  const [flags, applyFlags] = useOptimistic(
    { is_available: product.is_available, is_featured: product.is_featured, status: product.status },
    (current, patch: Partial<Pick<ProductRow, "is_available" | "is_featured" | "status">>) => ({ ...current, ...patch }),
  );
  const [pending, startTransition] = useTransition();

  function update(patch: Partial<typeof flags>, success: string) {
    startTransition(async () => {
      applyFlags(patch);
      const r = await updateProductFlags(product.id, patch);
      if (r.ok) toast.success(success);
      else toast.error(r.error);
    });
  }

  const unit = product.sale_price_minor ?? product.price_minor;

  return (
    <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
      <Link href={`/admin/products/${product.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface-2">
          <SmartImage src={product.image_path} alt="" fill sizes="56px" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{product.name}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
            <span>{categoryName}</span>
            <span className="tabular-nums text-ink">{formatMoney(unit, currency)}</span>
            {product.sale_price_minor != null ? (
              <s className="tabular-nums">{formatMoney(product.price_minor, currency)}</s>
            ) : null}
            {flags.status !== "published" ? <Badge tone="muted">{STATUS_LABEL[flags.status]}</Badge> : null}
          </span>
        </span>
      </Link>

      <div className="flex items-center gap-1 ms-auto">
        <label className="flex items-center gap-2 px-1 text-sm text-ink-2">
          <span className="hidden sm:inline">متوفر</span>
          <SwitchControl
            checked={flags.is_available}
            disabled={pending}
            ariaLabel={`${product.name} متوفر`}
            onCheckedChange={(v) => update({ is_available: v }, v ? "أصبح المنتج متوفراً" : "تم تعليم المنتج كغير متوفر")}
          />
        </label>
        <button
          type="button"
          disabled={pending}
          aria-pressed={flags.is_featured}
          aria-label={flags.is_featured ? `إلغاء تمييز ${product.name}` : `تمييز ${product.name}`}
          onClick={() => update({ is_featured: !flags.is_featured }, flags.is_featured ? "أُزيل من المميزة" : "أُضيف إلى المميزة")}
          className={cn(
            "pressable inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2",
            flags.is_featured ? "text-accent" : "text-ink-2",
          )}
        >
          <Star weight={flags.is_featured ? "fill" : "regular"} className="size-5" />
        </button>
        {flags.status === "archived" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => update({ status: "draft" }, "أُعيد المنتج كمسودة")}
            aria-label={`استعادة ${product.name} من الأرشيف`}
            className="pressable inline-flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
          >
            <ArrowCounterClockwise className="size-5" />
          </button>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => update({ status: "archived" }, "تمت أرشفة المنتج")}
            aria-label={`أرشفة ${product.name}`}
            className="pressable inline-flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
          >
            <Archive className="size-5" />
          </button>
        )}
        <Link
          href={`/admin/products/${product.id}`}
          aria-label={`تعديل ${product.name}`}
          className="pressable inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2"
        >
          <PencilSimple className="size-5" />
        </Link>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`حذف ${product.name}`}
          className="pressable inline-flex size-10 items-center justify-center rounded-full text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          <Trash className="size-5" />
        </button>
      </div>
    </div>
  );
}
