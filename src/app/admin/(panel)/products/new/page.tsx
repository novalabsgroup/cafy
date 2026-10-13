import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { getAdminCategories, getAdminSettings } from "@/lib/data/admin";
import { ProductForm } from "@/components/admin/product-form";
import { EmptyPanel } from "@/components/admin/empty-panel";
import { buttonClasses } from "@/components/ui/button";
import { Stack } from "@phosphor-icons/react/ssr";

export const metadata: Metadata = { title: "منتج جديد" };

async function NewProductPageContent({ searchParams }: PageProps<"/admin/products/new">) {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;
  const [categories, settings, params] = await Promise.all([getAdminCategories(ctx), getAdminSettings(ctx), searchParams]);

  if (!categories.length) {
    return (
      <EmptyPanel
        Icon={Stack}
        title="أضف قسماً أولاً"
        body="كل منتج ينتمي إلى قسم في المنيو."
        action={
          <Link href="/admin/categories?new=1" className={buttonClasses()}>
            قسم جديد
          </Link>
        }
      />
    );
  }

  // Optional ?category= preselects the category (e.g. from a filtered list).
  const preselect = typeof params.category === "string" ? params.category : "";
  const ordered = categories.some((c) => c.id === preselect)
    ? [...categories.filter((c) => c.id === preselect), ...categories.filter((c) => c.id !== preselect)]
    : categories;

  return <ProductForm product={null} categories={ordered} currency={settings?.currency ?? "TRY"} />;
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function NewProductPage(props: PageProps<"/admin/products/new">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <NewProductPageContent {...props} />
    </Suspense>
  );
}
