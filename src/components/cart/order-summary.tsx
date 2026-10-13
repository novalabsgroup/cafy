"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowsOut, Info, PencilSimple, Printer, Warning, X } from "@phosphor-icons/react";
import { validateCart, type OrderSummary } from "@/lib/actions/cart";
import { cartRequestFrom, useCart } from "@/lib/cart/store";
import type { CartIssue } from "@/lib/cart/pricing";
import { formatMoney } from "@/lib/money";
import { Button, buttonClasses } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/components/ui/cn";

type View =
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | { kind: "review"; summary: OrderSummary }
  | { kind: "ready"; summary: OrderSummary };

const dateFormat = new Intl.DateTimeFormat("ar-u-nu-latn", { dateStyle: "full", timeStyle: "short" });

export function OrderSummaryView() {
  const hydrated = useCart((s) => s.hydrated);
  const replaceWithServerLines = useCart((s) => s.replaceWithServerLines);
  const setCartOpen = useCart((s) => s.setOpen);
  const [view, setView] = useState<View>({ kind: "loading" });
  const started = useRef(false);

  const run = useCallback(async () => {
    const state = useCart.getState();
    if (state.lines.length === 0) {
      setView({ kind: "empty" });
      return;
    }
    setView({ kind: "loading" });
    try {
      const result = await validateCart(cartRequestFrom(state));
      if (!result.ok) {
        setView({ kind: "error", message: result.error });
        return;
      }
      if (result.summary.issues.length > 0) {
        setView({ kind: "review", summary: result.summary });
      } else {
        // Same items, now carrying server prices (and merged duplicates).
        replaceWithServerLines(result.summary.lines);
        setView({ kind: "ready", summary: result.summary });
      }
    } catch {
      setView({ kind: "error", message: "تعذّر الاتصال. تحقق من الإنترنت ثم حاول مجدداً." });
    }
  }, [replaceWithServerLines]);

  useEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    void run();
  }, [hydrated, run]);

  if (view.kind === "loading") return <SummarySkeleton />;

  if (view.kind === "empty") {
    return (
      <StateCard title="لا يوجد طلب لعرضه" body="سلتك فارغة. أضف منتجات من المنيو لتجهيز الملخص.">
        <Link href="/menu" className={buttonClasses("primary", "md")}>
          تصفح المنيو
        </Link>
      </StateCard>
    );
  }

  if (view.kind === "error") {
    return (
      <StateCard title="تعذّر تجهيز الملخص" body={view.message} tone="warning">
        <Button onClick={() => void run()}>حاول مرة أخرى</Button>
        <Link href="/menu" className={buttonClasses("secondary", "md")}>
          العودة إلى المنيو
        </Link>
      </StateCard>
    );
  }

  if (view.kind === "review") {
    const { summary } = view;
    const nothingLeft = summary.lines.length === 0;
    return (
      <div className="rise-in mx-auto max-w-xl">
        <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-soft)] ring-1 ring-line/60 sm:p-8">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <Warning weight="fill" className="size-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl">تغيّرت بعض التفاصيل</h2>
              <p className="mt-1 text-ink-2">راجع التغييرات التالية قبل إصدار الملخص.</p>
            </div>
          </div>
          <ul className="mt-6 grid gap-3">
            {summary.issues.map((issue, i) => (
              <li key={i} className="rounded-2xl bg-surface-2/70 px-4 py-3">
                {describeIssue(issue, summary.currency)}
              </li>
            ))}
          </ul>
          {!nothingLeft ? (
            <div className="mt-6 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-ink-2">الإجمالي بعد التحديث</span>
              <span className="text-xl font-semibold tabular-nums">{formatMoney(summary.totalMinor, summary.currency)}</span>
            </div>
          ) : (
            <p className="mt-6 text-ink-2">لم يبقَ في السلة ما يمكن طلبه حالياً.</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {nothingLeft ? (
              <Link
                href="/menu"
                onClick={() => replaceWithServerLines([])}
                className={buttonClasses("primary", "md")}
              >
                العودة إلى المنيو
              </Link>
            ) : (
              <Button
                onClick={() => {
                  replaceWithServerLines(summary.lines);
                  setView({ kind: "ready", summary: { ...summary, issues: [] } });
                }}
              >
                موافق، أصدر الملخص
              </Button>
            )}
            <Button variant="secondary" onClick={() => setCartOpen(true)}>
              تعديل السلة
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <Receipt summary={view.summary} onEdit={() => setCartOpen(true)} />;
}

function describeIssue(issue: CartIssue, currency: string) {
  switch (issue.kind) {
    case "price_changed":
      return (
        <>
          تغيّر سعر <strong>{issue.name}</strong> من{" "}
          <span className="tabular-nums">{formatMoney(issue.fromMinor, currency)}</span> إلى{" "}
          <strong className="tabular-nums">{formatMoney(issue.toMinor, currency)}</strong>.
        </>
      );
    case "unavailable":
      return (
        <>
          <strong>{issue.name}</strong> غير متوفر حالياً، وسيُزال من الملخص.
        </>
      );
    case "removed":
      return <>أحد المنتجات لم يعد موجوداً في المنيو، وسيُزال من الملخص.</>;
  }
}

function Receipt({ summary, onEdit }: { summary: OrderSummary; onEdit: () => void }) {
  const [presenting, setPresenting] = useState(false);
  const when = dateFormat.format(new Date(summary.generatedAt));

  return (
    <>
      <div className="mx-auto max-w-xl">
        <ReceiptBody summary={summary} when={when} />

        <div className="rise-in mt-6 grid grid-cols-2 gap-3 [--base-delay:200ms] print:hidden sm:flex sm:flex-wrap">
          <Button size="lg" className="col-span-2 sm:col-auto" onClick={() => setPresenting(true)}>
            <ArrowsOut weight="bold" className="size-5" />
            عرض للموظف
          </Button>
          <Button size="lg" variant="secondary" onClick={() => window.print()}>
            <Printer className="size-5" />
            طباعة
          </Button>
          <Button size="lg" variant="secondary" onClick={onEdit}>
            <PencilSimple className="size-5" />
            تعديل
          </Button>
        </div>
        <p className="mt-4 text-center text-sm text-ink-2 print:hidden">
          الملخص يبقى محفوظاً على هذا الجهاز إلى أن تفرغ السلة.
        </p>
      </div>

      {presenting ? (
        <PresentationMode summary={summary} when={when} onClose={() => setPresenting(false)} />
      ) : null}
    </>
  );
}

function ReceiptBody({ summary, when, large }: { summary: OrderSummary; when: string; large?: boolean }) {
  const { currency } = summary;
  return (
    <article
      aria-label="ملخص الطلب"
      className={cn(
        "rise-in rounded-[var(--radius-card)] bg-surface shadow-[var(--shadow-lift)] ring-1 ring-line/60",
        "print:rounded-none print:shadow-none print:ring-0",
        large ? "p-6 text-lg" : "p-6 sm:p-8",
      )}
    >
      <header className="flex items-center gap-3 border-b border-dashed border-line pb-5">
        {summary.logoPath ? (
          <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-surface-2">
            <SmartImage src={summary.logoPath} alt="" fill sizes="48px" className="object-contain" />
          </span>
        ) : null}
        <div className="min-w-0">
          <p className={cn("font-display leading-tight", large ? "text-3xl" : "text-2xl")}>{summary.cafeName}</p>
          <p className="mt-0.5 text-sm text-ink-2">{when}</p>
        </div>
        {summary.tableNumber ? (
          <div className="ms-auto rounded-2xl bg-surface-2 px-4 py-2 text-center">
            <p className="text-xs text-ink-2">الطاولة</p>
            <p className={cn("font-bold tabular-nums", large ? "text-3xl" : "text-xl")}>{summary.tableNumber}</p>
          </div>
        ) : null}
      </header>

      <p className="mt-5 flex items-center gap-2 rounded-2xl bg-accent-soft px-4 py-3 font-semibold text-accent print:border print:border-black print:bg-transparent print:text-black">
        <Info weight="fill" className="size-5 shrink-0" />
        ملخص طلب: يتم التأكيد لدى الموظف
      </p>

      <ul className="mt-5 divide-y divide-dashed divide-line">
        {summary.lines.map((line, i) => (
          <li key={line.key} className="rise-in py-4" style={{ "--i": Math.min(i, 10), "--base-delay": "80ms" } as React.CSSProperties}>
            <div className="flex items-start justify-between gap-4">
              <p className="font-semibold">
                <span className="tabular-nums text-accent print:text-black">{line.quantity}×</span> {line.name}
              </p>
              <div className="shrink-0 text-end">
                <p className="font-semibold tabular-nums">{formatMoney(line.lineTotalMinor, currency)}</p>
                {line.lineDiscountMinor > 0 ? (
                  <s className="text-sm text-ink-2 tabular-nums">
                    {formatMoney(line.originalUnitPriceMinor * line.quantity, currency)}
                  </s>
                ) : null}
              </div>
            </div>
            <p className="mt-0.5 text-sm text-ink-2 tabular-nums">{formatMoney(line.unitPriceMinor, currency)} للقطعة</p>
            {line.note ? (
              <p className="mt-2 inline-block rounded-lg bg-surface-2 px-2.5 py-1 text-sm print:border print:border-black print:bg-transparent">
                ملاحظة: {line.note}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      {summary.orderNote ? (
        <div className="mt-2 rounded-2xl bg-surface-2/70 px-4 py-3 text-sm print:border print:border-black print:bg-transparent">
          <span className="font-semibold">ملاحظة الطلب: </span>
          {summary.orderNote}
        </div>
      ) : null}

      <dl className="mt-5 grid gap-2 border-t border-line pt-5">
        {summary.discountMinor > 0 ? (
          <>
            <div className="flex justify-between text-ink-2">
              <dt>المجموع قبل الخصم</dt>
              <dd className="tabular-nums">{formatMoney(summary.subtotalMinor, currency)}</dd>
            </div>
            <div className="flex justify-between text-accent print:text-black">
              <dt>الخصم</dt>
              <dd className="tabular-nums">- {formatMoney(summary.discountMinor, currency)}</dd>
            </div>
          </>
        ) : null}
        <div className="flex items-baseline justify-between">
          <dt className="font-semibold">الإجمالي ({summary.itemCount} {summary.itemCount === 1 ? "قطعة" : "قطع"})</dt>
          <dd className={cn("font-bold tabular-nums", large ? "text-3xl" : "text-2xl")}>{formatMoney(summary.totalMinor, currency)}</dd>
        </div>
      </dl>

      <footer className="mt-6 border-t border-dashed border-line pt-5 text-center">
        <p className="font-semibold">اعرض هذا الملخص للموظف لإتمام طلبك</p>
        <p className="mt-2 text-xs leading-relaxed text-ink-2">
          هذا ملخص للعرض فقط، وليس فاتورة ضريبية ولا يعني إرسال الطلب أو قبوله. يتحقق الموظف من الأسعار عند التنفيذ.
        </p>
      </footer>
    </article>
  );
}

// Full-screen, high-contrast view for handing the phone to staff. Keeps the
// screen awake where the Wake Lock API is available.
function PresentationMode({ summary, when, onClose }: { summary: OrderSummary; when: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      void lock?.release().catch(() => {});
      previouslyFocused?.focus();
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="عرض الملخص للموظف"
      className="fixed inset-0 z-[60] overflow-y-auto bg-bg px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] print:hidden"
    >
      <div className="mx-auto max-w-xl">
        <div className="mb-3 flex justify-end">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="pressable inline-flex h-11 items-center gap-2 rounded-full bg-surface-2 px-4 font-semibold"
          >
            <X weight="bold" className="size-4" />
            إغلاق العرض
          </button>
        </div>
        <ReceiptBody summary={summary} when={when} large />
      </div>
    </div>
  );
}

function StateCard({
  title,
  body,
  tone,
  children,
}: {
  title: string;
  body: string;
  tone?: "warning";
  children: React.ReactNode;
}) {
  return (
    <div className="rise-in mx-auto max-w-md rounded-[var(--radius-card)] bg-surface p-8 text-center shadow-[var(--shadow-soft)] ring-1 ring-line/60">
      {tone === "warning" ? <Warning weight="duotone" className="mx-auto size-10 text-amber-700 dark:text-amber-300" /> : null}
      <h2 className="mt-2 font-display text-2xl">{title}</h2>
      <p className="mt-2 text-ink-2">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="mx-auto max-w-xl rounded-[var(--radius-card)] bg-surface p-6 ring-1 ring-line/60 sm:p-8" aria-busy="true" aria-label="جارٍ التحقق من الأسعار">
      <div className="flex items-center gap-3 border-b border-dashed border-line pb-5">
        <div className="skeleton size-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-6 w-40 rounded-md" />
          <div className="skeleton h-4 w-56 rounded-md" />
        </div>
      </div>
      <div className="skeleton mt-5 h-12 rounded-2xl" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex justify-between gap-4 py-4">
          <div className="skeleton h-5 w-1/2 rounded-md" />
          <div className="skeleton h-5 w-20 rounded-md" />
        </div>
      ))}
      <div className="skeleton mt-4 h-8 rounded-lg" />
      <p className="mt-4 text-center text-sm text-ink-2">نتحقق من الأسعار والتوفر…</p>
    </div>
  );
}
