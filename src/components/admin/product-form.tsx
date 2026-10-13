"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CaretRight, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { CategoryRow, ProductRow } from "@/lib/database.types";
import { deleteProduct, saveProduct } from "@/lib/actions/admin/menu";
import { currencySymbol, minorToInput, parseMoneyInput } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/menu/product-card";
import { cn } from "@/components/ui/cn";
import { ConfirmDialog } from "./confirm-dialog";
import { Field, FormSection, Select, Switch, TextArea, TextInput } from "./fields";
import { ImageField } from "./image-field";
import { useUnsavedChanges } from "./use-unsaved-changes";

type Draft = {
  category_id: string;
  name: string;
  short_description: string;
  description: string;
  image_path: string | null;
  price: string;
  sale_price: string;
  status: ProductRow["status"];
  is_available: boolean;
  is_featured: boolean;
};

function toDraft(p: ProductRow | null, categories: CategoryRow[], currency: string): Draft {
  return {
    category_id: p?.category_id ?? categories[0]?.id ?? "",
    name: p?.name ?? "",
    short_description: p?.short_description ?? "",
    description: p?.description ?? "",
    image_path: p?.image_path ?? null,
    price: minorToInput(p?.price_minor, currency),
    sale_price: minorToInput(p?.sale_price_minor, currency),
    status: p?.status ?? "published",
    is_available: p?.is_available ?? true,
    is_featured: p?.is_featured ?? false,
  };
}

const STATUSES: { value: ProductRow["status"]; label: string; hint: string }[] = [
  { value: "published", label: "منشور", hint: "يظهر للزوار في المنيو" },
  { value: "draft", label: "مسودة", hint: "محفوظ في لوحة التحكم فقط" },
  { value: "archived", label: "مؤرشف", hint: "مخفي ومنفصل عن القائمة الرئيسية" },
];

export function ProductForm({
  product,
  categories,
  currency,
}: {
  product: ProductRow | null;
  categories: CategoryRow[];
  currency: string;
}) {
  const router = useRouter();
  const [baseline, setBaseline] = useState(() => toDraft(product, categories, currency));
  const [draft, setDraft] = useState(baseline);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  useUnsavedChanges(dirty && !pending);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  // Preview uses the same card the guests see.
  const price = parseMoneyInput(draft.price, currency);
  const sale = draft.sale_price ? parseMoneyInput(draft.sale_price, currency) : null;
  const preview = {
    id: product?.id ?? "preview",
    category_id: draft.category_id,
    name: draft.name || "اسم المنتج",
    short_description: draft.short_description || null,
    description: draft.description || null,
    image_path: draft.image_path,
    price_minor: price ?? 0,
    sale_price_minor: sale != null && price != null && sale < price ? sale : null,
    is_available: draft.is_available,
    is_featured: draft.is_featured,
  };

  function submit() {
    startTransition(async () => {
      const r = await saveProduct(product?.id ?? null, draft);
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        toast.error(r.error);
        return;
      }
      setErrors({});
      setBaseline(draft);
      toast.success(product ? "تم حفظ التعديلات" : "تمت إضافة المنتج");
      if (!product) router.replace(`/admin/products/${r.data.id}`);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/products" className="inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
            <CaretRight className="size-4" />
            المنتجات
          </Link>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl">{product ? product.name : "منتج جديد"}</h1>
        </div>
        {product ? (
          <Button variant="ghost" className="text-red-700 dark:text-red-400" onClick={() => setConfirmDelete(true)}>
            <Trash className="size-4" />
            حذف
          </Button>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="grid gap-6">
          <FormSection title="المعلومات الأساسية">
            <Field label="القسم" error={errors.category_id}>
              {(p) => (
                <Select {...p} value={draft.category_id} onChange={(e) => set("category_id", e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.is_visible ? "" : " (مخفي)"}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="اسم المنتج" error={errors.name}>
              {(p) => <TextInput {...p} value={draft.name} maxLength={120} onChange={(e) => set("name", e.target.value)} />}
            </Field>
            <Field label="وصف مختصر" optional hint="يظهر على بطاقة المنتج. سطر أو سطران." error={errors.short_description}>
              {(p) => (
                <TextInput {...p} value={draft.short_description} maxLength={200} onChange={(e) => set("short_description", e.target.value)} />
              )}
            </Field>
            <Field label="الوصف الكامل" optional hint="يظهر عند فتح تفاصيل المنتج." error={errors.description}>
              {(p) => (
                <TextArea {...p} rows={4} value={draft.description} maxLength={2000} onChange={(e) => set("description", e.target.value)} />
              )}
            </Field>
          </FormSection>

          <FormSection title="الصورة">
            <ImageField
              label="الصورة الرئيسية"
              value={draft.image_path}
              committedValue={baseline.image_path}
              onChange={(path) => set("image_path", path)}
              onBusyChange={setUploading}
              folder="products"
              aspect="wide"
              hint="يفضّل صورة أفقية واضحة للمنتج. تُقص تلقائياً بشكل موحد في الموقع."
              error={errors.image_path}
            />
          </FormSection>

          <FormSection title="السعر" description={`بالعملة الحالية (${currencySymbol(currency)}). يمكن استخدام كسور مثل 140.50.`}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="السعر" error={errors.price}>
                {(p) => (
                  <TextInput {...p} inputMode="decimal" dir="ltr" className="text-left" value={draft.price} onChange={(e) => set("price", e.target.value)} placeholder="140" />
                )}
              </Field>
              <Field label="السعر بعد الخصم" optional hint="يجب أن يكون أقل من السعر الأساسي." error={errors.sale_price}>
                {(p) => (
                  <TextInput {...p} inputMode="decimal" dir="ltr" className="text-left" value={draft.sale_price} onChange={(e) => set("sale_price", e.target.value)} placeholder="اختياري" />
                )}
              </Field>
            </div>
          </FormSection>

          <FormSection title="الحالة">
            <fieldset>
              <legend className="mb-2 text-sm font-medium">حالة النشر</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {STATUSES.map((s) => (
                  <label
                    key={s.value}
                    className={cn(
                      "cursor-pointer rounded-2xl p-3 ring-1 ring-line transition-shadow",
                      draft.status === s.value && "ring-2 ring-accent",
                    )}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={s.value}
                      checked={draft.status === s.value}
                      onChange={() => set("status", s.value)}
                      className="sr-only"
                    />
                    <span className="block font-medium">{s.label}</span>
                    <span className="mt-0.5 block text-xs text-ink-2">{s.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Switch
              label="متوفر الآن"
              description="المنتج غير المتوفر يظهر في المنيو لكن لا يمكن إضافته إلى السلة."
              checked={draft.is_available}
              onCheckedChange={(v) => set("is_available", v)}
            />
            <Switch
              label="منتج مميز"
              description="يظهر في قسم المختارات على الصفحة الرئيسية."
              checked={draft.is_featured}
              onCheckedChange={(v) => set("is_featured", v)}
            />
          </FormSection>
        </div>

        <aside className="lg:sticky lg:top-8">
          <p className="mb-2 text-sm font-medium text-ink-2">معاينة البطاقة</p>
          {/* Inert: the preview looks real but can't add to the cart. */}
          <div inert className="max-w-xs">
            <ProductCard product={preview} currency={currency} layout="vertical" />
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-bg/92 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-2xl lg:border lg:px-4">
        <div className="flex items-center gap-3 safe-bottom pb-0">
          <Button type="submit" loading={pending} disabled={uploading || (!dirty && Boolean(product))}>
            {product ? "حفظ التعديلات" : "إضافة المنتج"}
          </Button>
          <span className="text-sm text-ink-2" aria-live="polite">
            {uploading ? "انتظر انتهاء رفع الصورة…" : dirty ? "لديك تعديلات غير محفوظة" : product ? "كل التغييرات محفوظة" : ""}
          </span>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`حذف «${product?.name ?? ""}» نهائياً؟`}
        description="لا يمكن التراجع. للإخفاء المؤقت استخدم حالة «مؤرشف» بدلاً من الحذف."
        confirmLabel="حذف نهائي"
        pending={deleting}
        onConfirm={() =>
          startDelete(async () => {
            if (!product) return;
            const r = await deleteProduct(product.id);
            if (r.ok) {
              toast.success("تم حذف المنتج");
              setBaseline(draft); // no unsaved-changes prompt on the way out
              router.replace("/admin/products");
            } else toast.error(r.error);
          })
        }
      />
    </form>
  );
}
