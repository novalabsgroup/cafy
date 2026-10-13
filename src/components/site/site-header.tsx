"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { List, X } from "@phosphor-icons/react";
import { SmartImage } from "@/components/ui/smart-image";
import { CartButton } from "@/components/cart/cart-button";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";

export type NavLink = { href: string; label: string };

export function SiteHeader({
  cafeName,
  logoPath,
  links,
  overlayOnHome,
}: {
  cafeName: string;
  logoPath: string | null;
  links: NavLink[];
  /** The home page opens with a full-bleed photo, so the header starts transparent there. */
  overlayOnHome: boolean;
}) {
  const pathname = usePathname();
  const overlayRoute = overlayOnHome && pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { scrollY } = useScroll();

  // Only flips a boolean when crossing the threshold, so React re-renders twice
  // per scroll session at most rather than every frame.
  useMotionValueEvent(scrollY, "change", (y) => {
    const next = y > 24;
    if (next !== scrolled) setScrolled(next);
  });

  // Close the phone menu after navigating (adjusting state during render, not in an effect).
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  const transparent = overlayRoute && !scrolled && !menuOpen;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[70] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-ink"
      >
        تخطَّ إلى المحتوى
      </a>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-30 transition-[background-color,border-color,box-shadow,color] duration-300 print:hidden",
          transparent
            ? "border-b border-transparent text-cream"
            : "border-b border-line/70 bg-bg/85 text-ink shadow-[0_1px_0_rgb(0_0_0/0.02)] backdrop-blur-xl backdrop-saturate-150",
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8">
          <Link href="/" className="pressable flex min-w-0 items-center gap-2.5 rounded-full" aria-label={`${cafeName}، الصفحة الرئيسية`}>
            {logoPath ? (
              <span className="relative size-9 shrink-0 overflow-hidden rounded-full bg-surface-2">
                <SmartImage src={logoPath} alt="" fill sizes="36px" className="object-contain" />
              </span>
            ) : null}
            <span className="truncate font-display text-xl leading-none">{cafeName}</span>
          </Link>

          <nav aria-label="التنقل الرئيسي" className="ms-6 hidden lg:block">
            <ul className="flex items-center gap-1">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors duration-150",
                      transparent ? "text-cream/85 hover:bg-cream/10 hover:text-cream" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                      pathname === link.href && (transparent ? "text-cream" : "text-ink"),
                    )}
                    aria-current={pathname === link.href ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ms-auto flex items-center gap-1.5">
            <Link
              href="/menu"
              className={buttonClasses(transparent ? "glass" : "primary", "sm")}
            >
              المنيو
            </Link>
            <CartButton tone={transparent ? "light" : "default"} />
            <button
              ref={menuButtonRef}
              type="button"
              className={cn(
                "pressable inline-flex size-11 items-center justify-center rounded-full lg:hidden",
                transparent ? "hover:bg-cream/10" : "hover:bg-surface-2",
              )}
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X weight="bold" className="size-5" /> : <List weight="bold" className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={() => {
          setMenuOpen(false);
          menuButtonRef.current?.focus();
        }}
        links={links}
        pathname={pathname}
      />
    </>
  );
}

function MobileMenu({
  open,
  onClose,
  links,
  pathname,
}: {
  open: boolean;
  onClose: () => void;
  links: NavLink[];
  pathname: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape closes; focus moves into the panel and stays there while open.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>("a,button")?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>("a,button")];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  const all: NavLink[] = [{ href: "/menu", label: "المنيو" }, ...links.filter((l) => l.href !== "/menu")];

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            key="scrim"
            className="fixed inset-0 z-20 bg-night/40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            key="panel"
            ref={panelRef}
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="القائمة"
            className="fixed inset-x-0 top-16 z-20 origin-top rounded-b-[var(--radius-card)] border-b border-line bg-bg px-4 pt-2 pb-6 shadow-[var(--shadow-lift)] lg:hidden"
            initial={{ opacity: 0, transform: "translateY(-12px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transform: "translateY(-8px)", transition: { duration: 0.16 } }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            <nav aria-label="قائمة الهاتف">
              <ul className="flex flex-col">
                {all.map((link, i) => (
                  <motion.li
                    key={link.href}
                    initial={{ opacity: 0, transform: "translateY(6px)" }}
                    animate={{ opacity: 1, transform: "translateY(0px)" }}
                    transition={{ duration: 0.24, delay: 0.04 + i * 0.035, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <Link
                      href={link.href}
                      onClick={onClose}
                      aria-current={pathname === link.href ? "page" : undefined}
                      className="pressable flex min-h-13 items-center rounded-2xl px-3 font-display text-2xl text-ink hover:bg-surface-2 aria-[current=page]:text-accent"
                    >
                      {link.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </nav>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
