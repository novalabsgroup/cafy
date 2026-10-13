import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import Link from "next/link";
import { CaretLeft, Coffee, EyeSlash, GearSix, Plus, Prohibit, Stack, Star } from "@phosphor-icons/react/ssr";
import { requireAdminPage } from "@/lib/auth";
import { getAdminProducts, getDashboardCounts } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/admin-shell";
import { buttonClasses } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";

async function DashboardPageContent() {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;

  const [counts, products] = await Promise.all([getDashboardCounts(ctx), getAdminProducts(ctx)]);
  const unavailable = products.filter((p) => p.status === "published" && !p.is_available);

  // Only counts that exist in the data. No sales or order figures: this
  // version doesn't store orders.
  const stats = [
    { label: "الأقسام", value: counts.categories, Icon: Stack, href: "/admin/categories" },
    { label: "المنتجات", value: counts.products, note: `${counts.published} منشور، ${counts.drafts} مسودة`, Icon: Coffee, href: "/admin/products" },
    { label: "غير متوفر", value: counts.unavailable, Icon: Prohibit, href: "/admin/products?availability=unavailable" },
    { label: "المميزة", value: counts.featured, Icon: Star, href: "/admin/products?featured=1" },
  ];

  return (
    <>
      <PageHeader title="أهلاً بك" description={ctx.user.email ? `مسجّل الدخول باسم ${ctx.user.email}` : undefined} />

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, note, Icon, href }) => (
          <li key={label}>
            <Link href={href} className="pressable block h-full rounded-[var(--radius-card)] bg-surface p-5 ring-1 ring-line/70 hover:ring-accent/40">
              <Icon weight="duotone" className="size-6 text-accent" />
              <p className="mt-3 text-3xl font-semibold tabular-nums">{value}</p>
              <p className="mt-0.5 text-sm text-ink-2">{label}</p>
              {note ? <p className="mt-1 text-xs text-ink-2">{note}</p> : null}
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-8">
        <h2 className="font-display text-xl">اختصارات</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/admin/products/new" className={buttonClasses("primary")}>
            <Plus weight="bold" className="size-4" />
            منتج جديد
          </Link>
          <Link href="/admin/categories?new=1" className={buttonClasses("secondary")}>
            <Plus weight="bold" className="size-4" />
            قسم جديد
          </Link>
          <Link href="/admin/settings" className={buttonClasses("secondary")}>
            <GearSix className="size-4" />
            إعدادات الموقع
          </Link>
        </div>
      </section>

      <section className="mt-8 rounded-[var(--radius-card)] bg-surface p-5 ring-1 ring-line/70 sm:p-6">
        <div className="flex items-center gap-2">
          <EyeSlash weight="duotone" className="size-5 text-ink-2" />
          <h2 className="font-display text-xl">منتجات غير متوفرة حالياً</h2>
        </div>
        {unavailable.length ? (
          <ul className="mt-4 divide-y divide-line/70">
            {unavailable.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 py-3 hover:text-accent">
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                    <SmartImage src={p.image_path} alt="" fill sizes="44px" />
                  </span>
                  <span className="flex-1 font-medium">{p.name}</span>
                  <CaretLeft className="size-4 text-ink-2" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink-2">كل المنتجات المنشورة متوفرة.</p>
        )}
      </section>
    </>
  );
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function DashboardPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <DashboardPageContent />
    </Suspense>
  );
}
