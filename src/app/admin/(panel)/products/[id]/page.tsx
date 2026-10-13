import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { getAdminCategories, getAdminProduct, getAdminSettings } from "@/lib/data/admin";
import { ProductForm } from "@/components/admin/product-form";
import { uuidSchema } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "تعديل منتج" };

async function EditProductPageContent({ params }: PageProps<"/admin/products/[id]">) {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();

  const [product, categories, settings] = await Promise.all([
    getAdminProduct(ctx, id),
    getAdminCategories(ctx),
    getAdminSettings(ctx),
  ]);
  if (!product) notFound();

  // key: a fresh form when navigating between products.
  return <ProductForm key={product.id} product={product} categories={categories} currency={settings?.currency ?? "TRY"} />;
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <EditProductPageContent {...props} />
    </Suspense>
  );
}
