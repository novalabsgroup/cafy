"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MagnifyingGlass, X, CoffeeBean } from "@phosphor-icons/react";
import { cn } from "@/components/ui/cn";
import type { MenuCategory, PublicProduct } from "@/lib/data/public";
import { ProductCard } from "./product-card";

const EASE = [0.23, 1, 0.32, 1] as const;

/** Arabic-aware normalisation so "قهوه" finds "قهوة" and diacritics don't matter. */
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

export function MenuBrowser({ categories, currency }: { categories: MenuCategory[]; currency: string }) {
  const withProducts = useMemo(() => categories.filter((c) => c.products.length > 0), [categories]);
  const [activeId, setActiveId] = useState(withProducts[0]?.id ?? "");
  const [direction, setDirection] = useState(1);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const reduce = useReducedMotion();
  const tabsRef = useRef<HTMLDivElement>(null);
  const contentTopRef = useRef<HTMLDivElement>(null);

  const index = useMemo(
    () =>
      withProducts.flatMap((c) =>
        c.products.map((p) => ({
          product: p,
          category: c.name,
          haystack: normalize(`${p.name} ${p.short_description ?? ""} ${p.description ?? ""}`),
        })),
      ),
    [withProducts],
  );

  const searching = deferredQuery.trim().length > 0;
  const results: { product: PublicProduct; category: string }[] = useMemo(() => {
    if (!searching) return [];
    const terms = normalize(deferredQuery).split(" ").filter(Boolean);
    return index.filter((entry) => terms.every((t) => entry.haystack.includes(t)));
  }, [index, deferredQuery, searching]);

  const active = withProducts.find((c) => c.id === activeId) ?? withProducts[0];

  // Keep the active tab in view inside the horizontally scrolling bar.
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${activeId}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
  }, [activeId, reduce]);

  function selectCategory(id: string) {
    if (id === activeId && !query) return;
    const from = withProducts.findIndex((c) => c.id === activeId);
    const to = withProducts.findIndex((c) => c.id === id);
    setDirection(to >= from ? 1 : -1);
    setActiveId(id);
    setQuery("");
    // Bring the start of the list under the sticky bar if the user had scrolled far down.
    const top = contentTopRef.current;
    if (top && top.getBoundingClientRect().top < 0) {
      top.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  }

  function onTabKeyDown(e: React.KeyboardEvent) {
    const i = withProducts.findIndex((c) => c.id === activeId);
    // RTL: ArrowLeft moves forward.
    let next = -1;
    if (e.key === "ArrowLeft") next = Math.min(withProducts.length - 1, i + 1);
    if (e.key === "ArrowRight") next = Math.max(0, i - 1);
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = withProducts.length - 1;
    if (next < 0) return;
    e.preventDefault();
    selectCategory(withProducts[next].id);
    tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${withProducts[next].id}"]`)?.focus();
  }

  if (withProducts.length === 0) {
    return (
      <EmptyState
        title="المنيو قيد التحضير"
        body="لم تُنشر منتجات بعد. عُد قريباً، أو اسأل الموظف عن أصناف اليوم."
      />
    );
  }

  // Slide distance is in the reading direction: RTL "forward" content comes from the left.
  const offset = reduce ? 0 : 24;

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 border-b border-line/70 bg-bg/90 px-4 pt-3 pb-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:top-[72px] lg:-mx-8 lg:px-8">
        <div className="relative">
          <label htmlFor="menu-search" className="sr-only">
            ابحث في المنيو
          </label>
          <MagnifyingGlass aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-ink-2" />
          <input
            id="menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن مشروب أو حلوى…"
            autoComplete="off"
            enterKeyHint="search"
            className="h-12 w-full rounded-full border border-line bg-surface ps-12 pe-12 text-ink placeholder:text-ink-2/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="مسح البحث"
              className="pressable absolute end-1.5 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
            >
              <X weight="bold" className="size-4" />
            </button>
          ) : null}
        </div>

        <div
          ref={tabsRef}
          role="tablist"
          aria-label="أقسام المنيو"
          onKeyDown={onTabKeyDown}
          className="no-scrollbar -mx-4 mt-3 flex snap-x gap-1.5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
        >
          {withProducts.map((c) => {
            const selected = !searching && c.id === active?.id;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                data-tab={c.id}
                id={`tab-${c.id}`}
                aria-selected={selected}
                aria-controls="menu-panel"
                tabIndex={c.id === active?.id ? 0 : -1}
                onClick={() => selectCategory(c.id)}
                className={cn(
                  "pressable relative isolate max-w-[16rem] shrink-0 snap-start rounded-full px-4 py-2.5 text-[15px] font-medium",
                  selected ? "text-primary-ink" : "text-ink-2 hover:text-ink",
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId="menu-tab-indicator"
                    className="absolute inset-0 -z-10 rounded-full bg-primary"
                    transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
                  />
                ) : null}
                <span className="block truncate">{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div ref={contentTopRef} className="scroll-mt-40" />

      <div id="menu-panel" role="tabpanel" aria-labelledby={searching ? undefined : `tab-${active?.id}`} aria-label={searching ? "نتائج البحث" : undefined} className="pt-6">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          {searching ? (
            <motion.section
              key="search"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              aria-live="polite"
            >
              <p className="mb-4 text-sm text-ink-2">
                {results.length ? `${results.length} نتيجة لـ «${deferredQuery.trim()}»` : null}
              </p>
              {results.length ? (
                <ProductGrid products={results.map((r) => r.product)} currency={currency} />
              ) : (
                <EmptyState
                  title="لا توجد نتائج"
                  body={`لم نجد ما يطابق «${deferredQuery.trim()}». جرّب كلمة أخرى أو تصفح الأقسام.`}
                  action={{ label: "مسح البحث", onClick: () => setQuery("") }}
                />
              )}
            </motion.section>
          ) : active ? (
            <motion.section
              key={active.id}
              custom={direction}
              variants={{
                enter: (d: number) => ({ opacity: 0, transform: `translateX(${d * -offset}px)` }),
                center: { opacity: 1, transform: "translateX(0px)" },
                exit: (d: number) => ({ opacity: 0, transform: `translateX(${d * offset}px)` }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.24, ease: EASE }}
            >
              <header className="mb-5">
                <h2 className="font-display text-2xl text-ink sm:text-3xl">{active.name}</h2>
                {active.description ? <p className="mt-1 max-w-prose text-ink-2">{active.description}</p> : null}
              </header>
              <ProductGrid products={active.products} currency={currency} />
            </motion.section>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ProductGrid({ products, currency }: { products: PublicProduct[]; currency: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {products.map((p, i) => (
        // CSS (not JS) stagger: it plays on first paint, before hydration, so
        // products are never held back waiting for JavaScript.
        <li key={p.id} className="rise-in" style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
          <ProductCard product={p} currency={currency} priority={i < 2} />
        </li>
      ))}
    </ul>
  );
}

function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-ink-2">
        <CoffeeBean weight="duotone" className="size-7" />
      </span>
      <p className="mt-4 font-display text-xl">{title}</p>
      <p className="mt-1 max-w-sm text-ink-2">{body}</p>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="pressable mt-5 rounded-full border border-line bg-surface px-5 py-2.5 font-semibold hover:bg-surface-2"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
