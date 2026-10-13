import { EnvelopeSimple, MapPin, NavigationArrow, Phone, WhatsappLogo } from "@phosphor-icons/react/ssr";
import type { SiteData } from "@/lib/data/public";
import { safeHref, telHref, whatsappHref } from "@/lib/urls";
import { buttonClasses } from "@/components/ui/button";
import { HoursList } from "./hours-list";
import { SectionHeading } from "./section-heading";
import { SocialLinks } from "./social-links";

export function ContactSection({
  id,
  heading,
  subtitle,
  site,
}: {
  id: string;
  heading: string;
  subtitle: string | null;
  site: SiteData;
}) {
  const s = site.settings;
  const tel = telHref(s.phone);
  const wa = whatsappHref(s.whatsapp);
  const maps = safeHref(s.maps_url);

  // Every row is optional; empty fields simply don't render.
  const rows = [
    tel && { Icon: Phone, label: "الهاتف", value: s.phone!, href: tel, ltr: true },
    wa && { Icon: WhatsappLogo, label: "واتساب", value: s.whatsapp!, href: wa, ltr: true, external: true },
    s.email && { Icon: EnvelopeSimple, label: "البريد", value: s.email, href: `mailto:${s.email}`, ltr: true },
    s.address && { Icon: MapPin, label: "العنوان", value: s.address, href: maps ?? undefined, external: true },
  ].filter(Boolean) as {
    Icon: typeof Phone;
    label: string;
    value: string;
    href?: string;
    ltr?: boolean;
    external?: boolean;
  }[];

  const hasHours = site.hours.length > 0;

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 bg-surface/60 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading title={heading} subtitle={subtitle} />
        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="reveal lg:col-span-6">
            {rows.length ? (
              <ul className="grid gap-3">
                {rows.map(({ Icon, label, value, href, ltr, external }) => {
                  const content = (
                    <>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm text-ink-2">{label}</span>
                        <span className="block truncate font-semibold text-ink" dir={ltr ? "ltr" : undefined} style={ltr ? { textAlign: "right" } : undefined}>
                          {value}
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={label}>
                      {href ? (
                        <a
                          href={href}
                          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="pressable flex items-center gap-4 rounded-2xl p-2 hover:bg-surface-2"
                        >
                          {content}
                        </a>
                      ) : (
                        <div className="flex items-center gap-4 p-2">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {maps ? (
              <a href={maps} target="_blank" rel="noopener noreferrer" className={buttonClasses("primary", "md", "mt-6")}>
                <NavigationArrow weight="fill" className="size-4" />
                الاتجاهات على الخريطة
              </a>
            ) : null}

            <SocialLinks settings={s} className="mt-8" />
          </div>

          {hasHours ? (
            <div className="reveal lg:col-span-6">
              <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-soft)] ring-1 ring-line/60 sm:p-8">
                <h3 className="font-display text-xl">ساعات العمل</h3>
                <div className="mt-4">
                  <HoursList hours={site.hours} />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
