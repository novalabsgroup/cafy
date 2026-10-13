import Link from "next/link";
import { Suspense } from "react";
import { ArrowSquareOut, Coffee, SignOut } from "@phosphor-icons/react/ssr";
import { signOut } from "@/lib/actions/auth";
import { AdminNav, AdminNavList } from "./admin-nav";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[260px_1fr]">
      {/* Desktop sidebar (inline-start, the right edge in RTL) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-e border-line bg-surface/70 p-4 lg:flex">
        <Link href="/admin" className="flex items-center gap-2 px-3 py-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-ink">
            <Coffee weight="fill" className="size-5" />
          </span>
          <span className="font-display text-lg">لوحة التحكم</span>
        </Link>
        <nav aria-label="أقسام لوحة التحكم" className="mt-6 flex-1">
          <Suspense fallback={<AdminNavList variant="sidebar" pathname={null} />}>
            <AdminNav variant="sidebar" />
          </Suspense>
        </nav>
        <div className="grid gap-1 border-t border-line pt-3">
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-ink-2 hover:bg-surface-2 hover:text-ink"
          >
            <ArrowSquareOut className="size-5" />
            عرض الموقع
          </a>
          <form action={signOut}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-ink-2 hover:bg-surface-2 hover:text-ink"
            >
              <SignOut className="size-5" />
              تسجيل الخروج
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Phone and tablet: top bar with a scrollable section switcher */}
        <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-xl lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <span className="font-display text-lg">لوحة التحكم</span>
            <div className="flex items-center gap-1">
              <a
                href="/"
                target="_blank"
                rel="noopener"
                aria-label="عرض الموقع"
                className="inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2"
              >
                <ArrowSquareOut className="size-5" />
              </a>
              <form action={signOut}>
                <button
                  type="submit"
                  aria-label="تسجيل الخروج"
                  className="inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2"
                >
                  <SignOut className="size-5" />
                </button>
              </form>
            </div>
          </div>
          <nav aria-label="أقسام لوحة التحكم" className="no-scrollbar overflow-x-auto px-3 pb-2">
            <Suspense fallback={<AdminNavList variant="pills" pathname={null} />}>
              <AdminNav variant="pills" />
            </Suspense>
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-ink-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
