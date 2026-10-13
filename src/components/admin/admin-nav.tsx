"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatsCircle, Coffee, GearSix, Images, SquaresFour, Stack } from "@phosphor-icons/react";
import { cn } from "@/components/ui/cn";

const NAV = [
  { href: "/admin", label: "الرئيسية", Icon: SquaresFour },
  { href: "/admin/products", label: "المنتجات", Icon: Coffee },
  { href: "/admin/categories", label: "الأقسام", Icon: Stack },
  { href: "/admin/gallery", label: "المعرض", Icon: Images },
  { href: "/admin/testimonials", label: "آراء العملاء", Icon: ChatsCircle },
  { href: "/admin/settings", label: "الإعدادات", Icon: GearSix },
];

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");
}

type Variant = "sidebar" | "pills";

/** Plain list; `pathname` null renders without an active item (prerendered fallback). */
export function AdminNavList({ variant, pathname }: { variant: Variant; pathname: string | null }) {
  if (variant === "sidebar") {
    return (
      <ul className="grid gap-1">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition-colors duration-150",
                  active ? "bg-primary text-primary-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon weight={active ? "fill" : "regular"} className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="flex gap-1.5">
      {NAV.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium",
                active ? "bg-primary text-primary-ink" : "bg-surface text-ink-2 ring-1 ring-line/70",
              )}
            >
              <Icon weight={active ? "fill" : "regular"} className="size-4" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Highlights the current section. Must sit inside <Suspense>: the path is request data. */
export function AdminNav({ variant }: { variant: Variant }) {
  return <AdminNavList variant={variant} pathname={usePathname()} />;
}
