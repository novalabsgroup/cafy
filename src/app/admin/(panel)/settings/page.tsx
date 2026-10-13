import { Suspense } from "react";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getAdminHours, getAdminSections, getAdminSettings } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/admin-shell";
import { SettingsForms } from "@/components/admin/settings-forms";

export const metadata: Metadata = { title: "الإعدادات" };

async function SettingsPageContent({ searchParams }: PageProps<"/admin/settings">) {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return null;
  const [settings, hours, sections, params] = await Promise.all([
    getAdminSettings(ctx),
    getAdminHours(ctx),
    getAdminSections(ctx),
    searchParams,
  ]);

  if (!settings) {
    return (
      <p className="rounded-2xl bg-surface p-6 ring-1 ring-line/70">
        لا يوجد صف إعدادات في قاعدة البيانات. شغّل ملف البيانات الأولية <code dir="ltr">supabase/seed.sql</code>.
      </p>
    );
  }

  return (
    <>
      <PageHeader title="إعدادات الموقع" description="كل تغيير يظهر على الموقع فور الحفظ." />
      <SettingsForms
        settings={settings}
        hours={hours}
        sections={sections}
        initialTab={typeof params.tab === "string" ? params.tab : "identity"}
      />
    </>
  );
}

// Streams behind a skeleton so navigating between admin sections is instant.
export default function SettingsPage(props: PageProps<"/admin/settings">) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <SettingsPageContent {...props} />
    </Suspense>
  );
}
