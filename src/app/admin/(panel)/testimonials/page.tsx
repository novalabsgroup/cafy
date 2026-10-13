import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getAdminTestimonials } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/admin-shell";
import { TestimonialsManager } from "@/components/admin/testimonials-manager";

export const metadata: Metadata = { title: "آراء العملاء" };

async function TestimonialsPageContent() {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;
  const items = await getAdminTestimonials(ctx);

  return (
    <>
      <PageHeader
        title="آراء العملاء"
        description="تُدار يدوياً من هنا. لا يوجد نموذج عام لإرسال التقييمات، ولا ربط مع Google."
      />
      <TestimonialsManager items={items} />
    </>
  );
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function TestimonialsPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TestimonialsPageContent />
    </Suspense>
  );
}
