"use client";

import { useOptimistic, useTransition, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CaretDown, CaretUp, DotsSixVertical } from "@phosphor-icons/react";
import { toast } from "sonner";
import { cn } from "@/components/ui/cn";
import type { ActionResult } from "@/lib/auth";

/**
 * Drag to reorder (mouse, touch via the handle, or keyboard: Space then arrows),
 * plus explicit up/down buttons, which are easier on a phone. The new order is
 * shown immediately and rolled back if saving fails.
 */
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  renderItem,
  label,
}: {
  items: T[];
  onReorder: (ids: string[]) => Promise<ActionResult>;
  renderItem: (item: T) => ReactNode;
  label: string;
}) {
  // The new order shows immediately; the server data (refreshed after saving)
  // takes over afterwards, and a failed save falls back to it automatically.
  const [order, setOrder] = useOptimistic(items);
  const [pending, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function commit(next: T[]) {
    startTransition(async () => {
      setOrder(next);
      const result = await onReorder(next.map((i) => i.id));
      if (result.ok) toast.success("تم حفظ الترتيب");
      else toast.error(result.error);
    });
  }

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = order.findIndex((i) => i.id === e.active.id);
    const to = order.findIndex((i) => i.id === e.over!.id);
    commit(arrayMove(order, from, to));
  }

  function move(index: number, delta: -1 | 1) {
    const to = index + delta;
    if (to < 0 || to >= order.length) return;
    commit(arrayMove(order, index, to));
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: "لتحريك العنصر اضغط مسافة، ثم استخدم الأسهم، ثم مسافة للإفلات أو Escape للإلغاء." },
        announcements: {
          onDragStart: () => "بدأ السحب",
          onDragOver: ({ over }) => (over ? "فوق موضع جديد" : "خارج القائمة"),
          onDragEnd: ({ over }) => (over ? "تم الإفلات" : "أُلغي السحب"),
          onDragCancel: () => "أُلغي السحب",
        },
      }}
    >
      <SortableContext items={order.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul aria-label={label} aria-busy={pending || undefined} className="grid gap-2">
          {order.map((item, index) => (
            <SortableRow
              key={item.id}
              id={item.id}
              first={index === 0}
              last={index === order.length - 1}
              disabled={pending}
              onUp={() => move(index, -1)}
              onDown={() => move(index, 1)}
            >
              {renderItem(item)}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({
  id,
  first,
  last,
  disabled,
  onUp,
  onDown,
  children,
}: {
  id: string;
  first: boolean;
  last: boolean;
  disabled: boolean;
  onUp: () => void;
  onDown: () => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "relative flex items-center gap-2 rounded-2xl bg-surface p-2 ring-1 ring-line/70",
        isDragging && "z-10 shadow-[var(--shadow-lift)] ring-accent/50",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label="اسحب لتغيير الترتيب"
        className="inline-flex size-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-ink-2 hover:bg-surface-2 active:cursor-grabbing"
      >
        <DotsSixVertical weight="bold" className="size-5" />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0 flex-col">
        <button
          type="button"
          onClick={onUp}
          disabled={first || disabled}
          aria-label="تحريك للأعلى"
          className="inline-flex size-8 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 disabled:opacity-30"
        >
          <CaretUp weight="bold" className="size-4" />
        </button>
        <button
          type="button"
          onClick={onDown}
          disabled={last || disabled}
          aria-label="تحريك للأسفل"
          className="inline-flex size-8 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 disabled:opacity-30"
        >
          <CaretDown weight="bold" className="size-4" />
        </button>
      </div>
    </li>
  );
}
