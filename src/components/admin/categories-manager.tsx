"use client";

import { useOptimistic, useState, useTransition } from "react";
import { PencilSimple, Plus, Stack, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { AdminCategory } from "@/lib/data/admin";
import { deleteCategory, reorderItems, saveCategory, setCategoryVisibility } from "@/lib/actions/admin/menu";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { SmartImage } from "@/components/ui/smart-image";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "./confirm-dialog";
import { Field, Select, Switch, SwitchControl, TextArea, TextInput } from "./fields";
import { ImageField } from "./image-field";
import { SortableList } from "./sortable-list";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { EmptyPanel } from "./empty-panel";

type Draft = { name: string; description: string; image_path: string | null; is_visible: boolean };

const emptyDraft: Draft = { name: "", description: "", image_path: null, is_visible: true };

export function CategoriesManager({ categories, startWithNew }: { categories: AdminCategory[]; startWithNew: boolean }) {
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(startWithNew ? "new" : null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus weight="bold" className="size-4" />
          قسم جديد
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyPanel
          Icon={Stack}
          title="لا توجد أقسام بعد"
          body="ابدأ بإضافة قسم مثل «مشروبات ساخنة»، ثم أضف المنتجات إليه."
          action={<Button onClick={() => setEditing("new")}>إضافة أول قسم</Button>}
        />
      ) : (
        <SortableList
          label="الأقسام"
          items={categories}
          onReorder={(ids) => reorderItems("categories", ids)}
          renderItem={(c) => <CategoryRow category={c} onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)} />}
        />
      )}

      <CategoryForm
        key={editing === "new" ? "new" : editing?.id ?? "closed"}
        open={editing !== null}
        category={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
      />

      <DeleteCategoryDialog
        key={deleting?.id ?? "none"}
        category={deleting}
        others={categories.filter((c) => c.id !== deleting?.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function CategoryRow({ category, onEdit, onDelete }: { category: AdminCategory; onEdit: () => void; onDelete: () => void }) {
  // Shows the new value instantly; reverts on its own if the save fails.
  const [visible, setVisible] = useOptimistic(category.is_visible);
  const [pending, startTransition] = useTransition();


  return (
    <div className="flex items-center gap-3">
      <span className="relative hidden size-12 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:block">
        <SmartImage src={category.image_path} alt="" fill sizes="48px" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{category.name}</p>
        <p className="text-sm text-ink-2">
          {category.product_count} {category.product_count === 1 ? "منتج" : "منتجات"}
          {!visible ? <Badge tone="muted" className="ms-2">مخفي</Badge> : null}
        </p>
      </div>
      <SwitchControl
        checked={visible}
        disabled={pending}
        ariaLabel={`إظهار ${category.name} للزوار`}
        onCheckedChange={(next) => {
          startTransition(async () => {
            setVisible(next);
            const r = await setCategoryVisibility(category.id, next);
            if (r.ok) toast.success(next ? "أصبح القسم ظاهراً" : "تم إخفاء القسم");
            else toast.error(r.error);
          });
        }}
      />
      <button type="button" onClick={onEdit} aria-label={`تعديل ${category.name}`} className="pressable inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2">
        <PencilSimple className="size-5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`حذف ${category.name}`}
        className="pressable inline-flex size-10 items-center justify-center rounded-full text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
      >
        <Trash className="size-5" />
      </button>
    </div>
  );
}

function CategoryForm({ open, category, onClose }: { open: boolean; category: AdminCategory | null; onClose: () => void }) {
  const initial: Draft = category
    ? { name: category.name, description: category.description ?? "", image_path: category.image_path, is_visible: category.is_visible }
    : emptyDraft;
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useUnsavedChanges(open && dirty);

  function close() {
    if (dirty && !pending && !window.confirm("لديك تعديلات غير محفوظة. إغلاق دون حفظ؟")) return;
    onClose();
  }

  function submit() {
    startTransition(async () => {
      const r = await saveCategory(category?.id ?? null, draft);
      if (r.ok) {
        toast.success(category ? "تم حفظ القسم" : "تمت إضافة القسم");
        onClose();
      } else {
        setErrors(r.fieldErrors ?? {});
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => (next ? null : close())}
      title={category ? "تعديل القسم" : "قسم جديد"}
      footer={
        <div className="flex gap-2 pb-1">
          <Button onClick={submit} loading={pending} disabled={uploading} className="flex-1 sm:flex-none">
            حفظ
          </Button>
          <Button variant="secondary" onClick={close} disabled={pending}>
            إلغاء
          </Button>
        </div>
      }
    >
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="اسم القسم" error={errors.name}>
          {(p) => <TextInput {...p} value={draft.name} maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />}
        </Field>
        <Field label="الوصف" optional error={errors.description}>
          {(p) => (
            <TextArea {...p} value={draft.description} maxLength={500} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          )}
        </Field>
        <ImageField
          label="صورة القسم"
          value={draft.image_path}
          committedValue={category?.image_path ?? null}
          onChange={(image_path) => setDraft((d) => ({ ...d, image_path }))}
          onBusyChange={setUploading}
          folder="categories"
          aspect="wide"
          error={errors.image_path}
        />
        <Switch
          label="ظاهر للزوار"
          description="القسم المخفي وكل منتجاته لا تظهر في الموقع."
          checked={draft.is_visible}
          onCheckedChange={(is_visible) => setDraft({ ...draft, is_visible })}
        />
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}

function DeleteCategoryDialog({
  category,
  others,
  onClose,
}: {
  category: AdminCategory | null;
  others: AdminCategory[];
  onClose: () => void;
}) {
  // Keyed by category id, so this state starts fresh for each deletion.
  const [mode, setMode] = useState<"move" | "delete">(others.length ? "move" : "delete");
  const [target, setTarget] = useState(others[0]?.id ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [pending, startTransition] = useTransition();
  const hasProducts = (category?.product_count ?? 0) > 0;

  function confirm() {
    if (!category) return;
    if (hasProducts && mode === "move" && !target) return toast.error("اختر القسم الذي ستنتقل إليه المنتجات");
    if (hasProducts && mode === "delete" && !confirmed) return toast.error("أكّد حذف المنتجات أولاً");

    startTransition(async () => {
      const r = await deleteCategory({
        id: category.id,
        products: hasProducts ? mode : "none",
        targetId: hasProducts && mode === "move" ? target : null,
      });
      if (r.ok) {
        toast.success("تم حذف القسم");
        onClose();
      } else toast.error(r.error);
    });
  }

  return (
    <ConfirmDialog
      open={category !== null}
      onOpenChange={(o) => !o && onClose()}
      title={`حذف «${category?.name ?? ""}»؟`}
      description={
        hasProducts
          ? `يحتوي هذا القسم على ${category?.product_count} ${category?.product_count === 1 ? "منتج" : "منتجات"}. اختر ماذا تريد أن تفعل بها.`
          : "لا يمكن التراجع عن هذا الإجراء."
      }
      confirmLabel="حذف القسم"
      pending={pending}
      onConfirm={confirm}
    >
      {hasProducts ? (
        <fieldset className="grid gap-3">
          <legend className="sr-only">ماذا نفعل بالمنتجات؟</legend>
          {others.length ? (
            <label className="flex items-start gap-3 rounded-2xl p-3 ring-1 ring-line has-[:checked]:ring-accent">
              <input type="radio" name="mode" checked={mode === "move"} onChange={() => setMode("move")} className="mt-1 accent-[var(--accent)]" />
              <span className="flex-1">
                <span className="block font-medium">نقل المنتجات إلى قسم آخر</span>
                {mode === "move" ? (
                  <Select value={target} onChange={(e) => setTarget(e.target.value)} className="mt-2" aria-label="القسم الجديد">
                    {others.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </Select>
                ) : null}
              </span>
            </label>
          ) : null}
          <label className="flex items-start gap-3 rounded-2xl p-3 ring-1 ring-line has-[:checked]:ring-red-600">
            <input type="radio" name="mode" checked={mode === "delete"} onChange={() => setMode("delete")} className="mt-1 accent-red-700" />
            <span className="flex-1">
              <span className="block font-medium text-red-800 dark:text-red-300">حذف المنتجات نهائياً مع القسم</span>
              {mode === "delete" ? (
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="size-4 accent-red-700" />
                  أفهم أن {category?.product_count} {category?.product_count === 1 ? "منتجاً سيُحذف" : "منتجات ستُحذف"} ولا يمكن استعادتها
                </label>
              ) : null}
            </span>
          </label>
        </fieldset>
      ) : null}
    </ConfirmDialog>
  );
}
