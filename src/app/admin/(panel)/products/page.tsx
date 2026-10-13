import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { requireAdminPage } from "@/lib/auth";
import { getAdminCategories, getAdminProducts, getAdminSettings } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/admin-shell";
import { ProductsManager, type ProductFilters } from "@/components/admin/products-manager";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "المنتجات" };

function one(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

async function ProductsPageContent({ searchParams }: PageProps<"/admin/products">) {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;
  const [products, categories, settings, params] = await Promise.all([
    getAdminProducts(ctx),
    getAdminCategories(ctx),
    getAdminSettings(ctx),
    searchParams,
  ]);

  const availability = one(params.availability);
  const status = one(params.status);
  const filters: ProductFilters = {
    q: one(params.q).slice(0, 100),
    category: categories.some((c) => c.id === one(params.category)) ? one(params.category) : "",
    availability: availability === "available" || availability === "unavailable" ? availability : "",
    status: status === "published" || status === "draft" || status === "archived" ? status : "",
    featured: one(params.featured) === "1",
  };

  return (
    <>
      <PageHeader
        title="المنتجات"
        description="عدّل التوفر والتمييز مباشرة من القائمة، أو افتح المنتج لتعديل تفاصيله."
        actions={
          categories.length ? (
            <Link href="/admin/products/new" className={buttonClasses()}>
              <Plus weight="bold" className="size-4" />
              منتج جديد
            </Link>
          ) : null
        }
      />
      <ProductsManager
        products={products}
        categories={categories}
        currency={settings?.currency ?? "TRY"}
        initialFilters={filters}
      />
    </>
  );
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function ProductsPage(props: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <ProductsPageContent {...props} />
    </Suspense>
  );
}
