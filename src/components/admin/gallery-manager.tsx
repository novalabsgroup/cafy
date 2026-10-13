"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Images, PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { GalleryImageRow } from "@/lib/database.types";
import { deleteGalleryImage, saveGalleryImage, setContentVisibility } from "@/lib/actions/admin/content";
import { reorderItems } from "@/lib/actions/admin/menu";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { SmartImage } from "@/components/ui/smart-image";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "./confirm-dialog";
import { Field, Switch, SwitchControl, TextInput } from "./fields";
import { ImageField } from "./image-field";
import { SortableList } from "./sortable-list";
import { EmptyPanel } from "./empty-panel";
import { useUnsavedChanges } from "./use-unsaved-changes";

export function GalleryManager({ images }: { images: GalleryImageRow[] }) {
  const [editing, setEditing] = useState<GalleryImageRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<GalleryImageRow | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus weight="bold" className="size-4" />
          صورة جديدة
        </Button>
      </div>

      {images.length === 0 ? (
        <EmptyPanel
          Icon={Images}
          title="المعرض فارغ"
          body="أضف صوراً للمكان والمشروبات والأطباق. يختفي قسم المعرض من الموقع تلقائياً إن لم توجد صور."
          action={<Button onClick={() => setEditing("new")}>إضافة صورة</Button>}
        />
      ) : (
        <SortableList
          label="صور المعرض"
          items={images}
          onReorder={(ids) => reorderItems("gallery_images", ids)}
          renderItem={(img) => <GalleryRow image={img} onEdit={() => setEditing(img)} onDelete={() => setDeleting(img)} />}
        />
      )}

      <GalleryForm
        key={editing === "new" ? "new" : editing?.id ?? "closed"}
        open={editing !== null}
        image={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="حذف الصورة من المعرض؟"
        description="ستُحذف الصورة نهائياً إن لم تكن مستخدمة في مكان آخر من الموقع."
        confirmLabel="حذف"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            if (!deleting) return;
            const r = await deleteGalleryImage(deleting.id);
            if (r.ok) {
              toast.success("تم حذف الصورة");
              setDeleting(null);
            } else toast.error(r.error);
          })
        }
      />
    </>
  );
}

function GalleryRow({ image, onEdit, onDelete }: { image: GalleryImageRow; onEdit: () => void; onDelete: () => void }) {
  // Shows the new value instantly; reverts on its own if the save fails.
  const [visible, setVisible] = useOptimistic(image.is_visible);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-3">
      <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-2">
        <SmartImage src={image.image_path} alt="" fill sizes="80px" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{image.caption || image.alt_text}</p>
        <p className="truncate text-sm text-ink-2">
          {image.alt_text}
          {!visible ? <Badge tone="muted" className="ms-2">مخفية</Badge> : null}
        </p>
      </div>
      <SwitchControl
        checked={visible}
        disabled={pending}
        ariaLabel="إظهار الصورة للزوار"
        onCheckedChange={(next) => {
          startTransition(async () => {
            setVisible(next);
            const r = await setContentVisibility("gallery_images", image.id, next);
            if (r.ok) toast.success(next ? "أصبحت الصورة ظاهرة" : "تم إخفاء الصورة");
            else toast.error(r.error);
          });
        }}
      />
      <button type="button" onClick={onEdit} aria-label="تعديل الصورة" className="pressable inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2">
        <PencilSimple className="size-5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="حذف الصورة"
        className="pressable inline-flex size-10 items-center justify-center rounded-full text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
      >
        <Trash className="size-5" />
      </button>
    </div>
  );
}

function GalleryForm({ open, image, onClose }: { open: boolean; image: GalleryImageRow | null; onClose: () => void }) {
  const initial = {
    image_path: image?.image_path ?? null,
    alt_text: image?.alt_text ?? "",
    caption: image?.caption ?? "",
    is_visible: image?.is_visible ?? true,
  };
  const [draft, setDraft] = useState(initial);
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
      const r = await saveGalleryImage(image?.id ?? null, draft);
      if (r.ok) {
        toast.success(image ? "تم حفظ الصورة" : "أُضيفت الصورة إلى المعرض");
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
      title={image ? "تعديل صورة" : "صورة جديدة"}
      footer={
        <div className="flex gap-2 pb-1">
          <Button onClick={submit} loading={pending} disabled={uploading}>
            حفظ
          </Button>
          <Button variant="secondary" onClick={close} disabled={pending}>
            إلغاء
          </Button>
        </div>
      }
    >
      <div className="grid gap-5">
        <ImageField
          label="الصورة"
          optional={false}
          value={draft.image_path}
          committedValue={image?.image_path ?? null}
          onChange={(image_path) => setDraft((d) => ({ ...d, image_path }))}
          onBusyChange={setUploading}
          folder="gallery"
          maxSize={2000}
          aspect="wide"
          error={errors.image_path}
        />
        <Field label="وصف الصورة" hint="يقرؤه قارئ الشاشة ومحركات البحث. مثال: صالة الكافيه مع إضاءة دافئة." error={errors.alt_text}>
          {(p) => <TextInput {...p} value={draft.alt_text} maxLength={200} onChange={(e) => setDraft({ ...draft, alt_text: e.target.value })} />}
        </Field>
        <Field label="تعليق قصير" optional hint="يظهر أسفل الصورة في العارض." error={errors.caption}>
          {(p) => <TextInput {...p} value={draft.caption} maxLength={200} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} />}
        </Field>
        <Switch label="ظاهرة للزوار" checked={draft.is_visible} onCheckedChange={(is_visible) => setDraft({ ...draft, is_visible })} />
      </div>
    </Sheet>
  );
}
