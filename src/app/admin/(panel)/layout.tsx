import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { NoAccess } from "@/components/admin/no-access";

// The dashboard is per-user and always fresh, so it opts out of instant
// (prerendered) navigation validation and renders at request time.
export const instant = false;

// The shell renders immediately; the session check streams in behind it.
// Each page and every server action re-checks admin membership itself, and
// RLS enforces it again in the database.
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell>
      <Suspense fallback={<PanelSkeleton />}>
        <Gate>{children}</Gate>
      </Suspense>
    </AdminShell>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const ctx = await requireAdminPage();
  if ("forbidden" in ctx) return <NoAccess email={ctx.email} />;
  return children;
}

function PanelSkeleton() {
  return (
    <div aria-busy="true" aria-label="جارٍ التحميل">
      <div className="skeleton h-9 w-48 rounded-lg" />
      <div className="skeleton mt-3 h-5 w-72 max-w-full rounded-md" />
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-28 rounded-[var(--radius-card)]" />
        ))}
      </div>
      <div className="mt-6 grid gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-16 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
