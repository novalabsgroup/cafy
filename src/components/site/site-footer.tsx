import Link from "next/link";
import type { SiteData } from "@/lib/data/public";
import { SmartImage } from "@/components/ui/smart-image";
import { telHref, whatsappHref } from "@/lib/urls";
import { SocialLinks } from "./social-links";
import type { NavLink } from "./site-header";

export function SiteFooter({ site, links }: { site: SiteData; links: NavLink[] }) {
  const s = site.settings;
  const tel = telHref(s.phone);
  const wa = whatsappHref(s.whatsapp);

  return (
    <footer className="border-t border-line bg-bg print:hidden">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            {s.logo_path ? (
              <span className="relative size-11 overflow-hidden rounded-full bg-surface-2">
                <SmartImage src={s.logo_path} alt="" fill sizes="44px" className="object-contain" />
              </span>
            ) : null}
            <span className="font-display text-2xl">{s.cafe_name}</span>
          </div>
          {s.tagline ? <p className="mt-3 max-w-sm text-ink-2">{s.tagline}</p> : null}
          <SocialLinks settings={s} className="mt-6" />
        </div>

        <nav aria-label="روابط الفوتر" className="md:col-span-3">
          <p className="font-semibold">روابط</p>
          <ul className="mt-3 grid gap-2">
            {[{ href: "/menu", label: "المنيو" }, ...links.filter((l) => l.href !== "/menu")].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-ink-2 hover:text-ink">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-4">
          <p className="font-semibold">تواصل</p>
          <ul className="mt-3 grid gap-2 text-ink-2">
            {tel ? (
              <li>
                <a href={tel} dir="ltr" className="hover:text-ink">
                  {s.phone}
                </a>
              </li>
            ) : null}
            {wa ? (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                  واتساب
                </a>
              </li>
            ) : null}
            {s.email ? (
              <li>
                <a href={`mailto:${s.email}`} className="hover:text-ink">
                  {s.email}
                </a>
              </li>
            ) : null}
            {s.address ? <li>{s.address}</li> : null}
          </ul>
        </div>
      </div>
      {s.footer_text ? (
        <div className="border-t border-line/70">
          <p className="mx-auto max-w-7xl px-4 py-5 text-sm text-ink-2 sm:px-6 lg:px-8">{s.footer_text}</p>
        </div>
      ) : null}
    </footer>
  );
}
