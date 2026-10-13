"use client";

import { useOptimistic, useState, useTransition } from "react";
import { ChatsCircle, PencilSimple, Plus, Star, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { TestimonialRow } from "@/lib/database.types";
import { deleteTestimonial, saveTestimonial, setContentVisibility } from "@/lib/actions/admin/content";
import { reorderItems } from "@/lib/actions/admin/menu";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { ConfirmDialog } from "./confirm-dialog";
import { Field, Switch, SwitchControl, TextArea, TextInput } from "./fields";
import { SortableList } from "./sortable-list";
import { EmptyPanel } from "./empty-panel";
import { useUnsavedChanges } from "./use-unsaved-changes";

export function TestimonialsManager({ items }: { items: TestimonialRow[] }) {
  const [editing, setEditing] = useState<TestimonialRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<TestimonialRow | null>(null);
  const [pending, startTransition] = useTransition();
  const samples = items.filter((t) => t.is_sample).length;

  return (
    <>
      {samples ? (
        <p className="mb-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent">
          {samples} من الآراء الحالية تجريبية ويُكتب عليها «مثال» في الموقع. استبدلها بآراء حقيقية من ضيوفك أو احذفها.
        </p>
      ) : null}
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus weight="bold" className="size-4" />
          رأي جديد
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyPanel
          Icon={ChatsCircle}
          title="لا توجد آراء"
          body="أضف آراء ضيوفك يدوياً. يختفي القسم من الموقع إن لم توجد آراء ظاهرة."
          action={<Button onClick={() => setEditing("new")}>إضافة رأي</Button>}
        />
      ) : (
        <SortableList
          label="آراء العملاء"
          items={items}
          onReorder={(ids) => reorderItems("testimonials", ids)}
          renderItem={(t) => <TestimonialRowView item={t} onEdit={() => setEditing(t)} onDelete={() => setDeleting(t)} />}
        />
      )}

      <TestimonialForm
        key={editing === "new" ? "new" : editing?.id ?? "closed"}
        open={editing !== null}
        item={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`حذف رأي «${deleting?.author_name ?? ""}»؟`}
        description="لا يمكن التراجع عن الحذف. يمكنك إخفاء الرأي بدلاً من حذفه."
        confirmLabel="حذف"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            if (!deleting) return;
            const r = await deleteTestimonial(deleting.id);
            if (r.ok) {
              toast.success("تم حذف الرأي");
              setDeleting(null);
            } else toast.error(r.error);
          })
        }
      />
    </>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex text-accent" role="img" aria-label={`${rating} من 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} weight={i < rating ? "fill" : "regular"} className={cn("size-3.5", i >= rating && "opacity-35")} />
      ))}
    </span>
  );
}

function TestimonialRowView({ item, onEdit, onDelete }: { item: TestimonialRow; onEdit: () => void; onDelete: () => void }) {
  // Shows the new value instantly; reverts on its own if the save fails.
  const [visible, setVisible] = useOptimistic(item.is_visible);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">{item.author_name}</p>
          <Stars rating={item.rating} />
          {item.is_sample ? <Badge tone="muted">تجريبي</Badge> : null}
          {!visible ? <Badge tone="muted">مخفي</Badge> : null}
        </div>
        <p className="mt-0.5 line-clamp-1 text-sm text-ink-2">{item.body}</p>
      </div>
      <SwitchControl
        checked={visible}
        disabled={pending}
        ariaLabel={`إظهار رأي ${item.author_name}`}
        onCheckedChange={(next) => {
          startTransition(async () => {
            setVisible(next);
            const r = await setContentVisibility("testimonials", item.id, next);
            if (r.ok) toast.success(next ? "أصبح الرأي ظاهراً" : "تم إخفاء الرأي");
            else toast.error(r.error);
          });
        }}
      />
      <button type="button" onClick={onEdit} aria-label={`تعديل رأي ${item.author_name}`} className="pressable inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2">
        <PencilSimple className="size-5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`حذف رأي ${item.author_name}`}
        className="pressable inline-flex size-10 items-center justify-center rounded-full text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
      >
        <Trash className="size-5" />
      </button>
    </div>
  );
}

function TestimonialForm({ open, item, onClose }: { open: boolean; item: TestimonialRow | null; onClose: () => void }) {
  const initial = {
    author_name: item?.author_name ?? "",
    body: item?.body ?? "",
    rating: item?.rating ?? 5,
    is_visible: item?.is_visible ?? true,
    is_sample: item?.is_sample ?? false,
  };
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useUnsavedChanges(open && dirty);

  function close() {
    if (dirty && !pending && !window.confirm("لديك تعديلات غير محفوظة. إغلاق دون حفظ؟")) return;
    onClose();
  }

  function submit() {
    startTransition(async () => {
      const r = await saveTestimonial(item?.id ?? null, draft);
      if (r.ok) {
        toast.success(item ? "تم حفظ الرأي" : "أُضيف الرأي");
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
      title={item ? "تعديل رأي" : "رأي جديد"}
      footer={
        <div className="flex gap-2 pb-1">
          <Button onClick={submit} loading={pending}>
            حفظ
          </Button>
          <Button variant="secondary" onClick={close} disabled={pending}>
            إلغاء
          </Button>
        </div>
      }
    >
      <div className="grid gap-5">
        <Field label="اسم العميل" error={errors.author_name}>
          {(p) => <TextInput {...p} value={draft.author_name} maxLength={80} onChange={(e) => setDraft({ ...draft, author_name: e.target.value })} />}
        </Field>
        <Field label="نص الرأي" hint="يفضّل ألا يتجاوز ثلاثة أسطر." error={errors.body}>
          {(p) => <TextArea {...p} rows={4} value={draft.body} maxLength={600} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />}
        </Field>
        <fieldset>
          <legend className="text-sm font-medium">التقييم</legend>
          <div className="mt-2 flex gap-1" role="radiogroup" aria-label="التقييم من 1 إلى 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={draft.rating === n}
                aria-label={`${n} من 5`}
                onClick={() => setDraft({ ...draft, rating: n })}
                className="pressable inline-flex size-11 items-center justify-center rounded-full text-accent hover:bg-surface-2"
              >
                <Star weight={n <= draft.rating ? "fill" : "regular"} className={cn("size-6", n > draft.rating && "opacity-40")} />
              </button>
            ))}
          </div>
          {errors.rating ? <p className="mt-1 text-sm text-red-700">{errors.rating}</p> : null}
        </fieldset>
        <Switch label="ظاهر للزوار" checked={draft.is_visible} onCheckedChange={(is_visible) => setDraft({ ...draft, is_visible })} />
        <Switch
          label="رأي تجريبي"
          description="يُعرض مع وسم «مثال» حتى لا يُفهم أنه رأي حقيقي."
          checked={draft.is_sample}
          onCheckedChange={(is_sample) => setDraft({ ...draft, is_sample })}
        />
      </div>
    </Sheet>
  );
}
