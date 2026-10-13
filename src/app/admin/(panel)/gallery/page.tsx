import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getAdminGallery } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/admin-shell";
import { GalleryManager } from "@/components/admin/gallery-manager";

export const metadata: Metadata = { title: "المعرض" };

async function GalleryPageContent() {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;
  const images = await getAdminGallery(ctx);

  return (
    <>
      <PageHeader title="معرض الصور" description="الصور الظاهرة تُعرض على الصفحة الرئيسية بنفس هذا الترتيب." />
      <GalleryManager images={images} />
    </>
  );
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function GalleryPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <GalleryPageContent />
    </Suspense>
  );
}
