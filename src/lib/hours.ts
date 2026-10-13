import type { BusinessHoursRow } from "@/lib/database.types";

// Display order starts on Monday (the working week in Turkey). Values follow
// JavaScript's getDay(): 0 = Sunday … 6 = Saturday.
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export const DAY_NAMES: Record<number, string> = {
  0: "الأحد",
  1: "الاثنين",
  2: "الثلاثاء",
  3: "الأربعاء",
  4: "الخميس",
  5: "الجمعة",
  6: "السبت",
};

/** "08:00:00" → "8:00 ص" */
export function formatTime(value: string | null) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const period = h < 12 ? "ص" : "م";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

export function formatShift(row: Pick<BusinessHoursRow, "is_closed" | "opens_at" | "closes_at">) {
  if (row.is_closed || !row.opens_at || !row.closes_at) return "مغلق";
  return `${formatTime(row.opens_at)} - ${formatTime(row.closes_at)}`;
}

export function sortHours<T extends { day_of_week: number }>(rows: T[]) {
  return [...rows].sort((a, b) => WEEK_ORDER.indexOf(a.day_of_week as 0) - WEEK_ORDER.indexOf(b.day_of_week as 0));
}
