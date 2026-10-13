import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getAdminCategories } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/admin-shell";
import { CategoriesManager } from "@/components/admin/categories-manager";

export const metadata: Metadata = { title: "الأقسام" };

async function CategoriesPageContent({ searchParams }: PageProps<"/admin/categories">) {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;
  const [categories, params] = await Promise.all([getAdminCategories(ctx), searchParams]);

  return (
    <>
      <PageHeader title="الأقسام" description="رتّب الأقسام بالسحب أو بالأسهم. الترتيب نفسه يظهر في المنيو." />
      <CategoriesManager categories={categories} startWithNew={params.new === "1"} />
    </>
  );
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function CategoriesPage(props: PageProps<"/admin/categories">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <CategoriesPageContent {...props} />
    </Suspense>
  );
}
