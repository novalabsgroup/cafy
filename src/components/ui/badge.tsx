import { cn } from "./cn";

type Tone = "accent" | "muted" | "warning" | "success";

const tones: Record<Tone, string> = {
  accent: "bg-accent-soft text-accent",
  muted: "bg-surface-2 text-ink-2",
  warning: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  success: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
};

export function Badge({ tone = "accent", className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
