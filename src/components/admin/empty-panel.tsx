import type { ComponentType, ReactNode } from "react";

export function EmptyPanel({
  Icon,
  title,
  body,
  action,
}: {
  Icon: ComponentType<{ className?: string; weight?: "duotone" }>;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-ink-2">
        <Icon weight="duotone" className="size-7" />
      </span>
      <p className="mt-4 font-display text-xl">{title}</p>
      <p className="mt-1 max-w-sm text-ink-2">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
