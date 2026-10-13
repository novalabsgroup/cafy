"use client";

import { useSyncExternalStore } from "react";
import { DAY_NAMES, formatShift, sortHours } from "@/lib/hours";
import { cn } from "@/components/ui/cn";

type Hours = { day_of_week: number; is_closed: boolean; opens_at: string | null; closes_at: string | null };

// "Today" depends on the visitor's clock, so it is only marked after hydration.
const subscribe = () => () => {};

export function HoursList({ hours }: { hours: Hours[] }) {
  const today = useSyncExternalStore(subscribe, () => new Date().getDay(), () => -1);

  return (
    <dl className="divide-y divide-line/70">
      {sortHours(hours).map((h) => {
        const isToday = h.day_of_week === today;
        return (
          <div
            key={h.day_of_week}
            className={cn("flex items-center justify-between gap-4 py-3", isToday && "font-semibold text-ink")}
          >
            <dt className="flex items-center gap-2">
              {DAY_NAMES[h.day_of_week]}
              {isToday ? <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">اليوم</span> : null}
            </dt>
            <dd className={cn("tabular-nums", !isToday && "text-ink-2", h.is_closed && "text-ink-2")}>{formatShift(h)}</dd>
          </div>
        );
      })}
    </dl>
  );
}
