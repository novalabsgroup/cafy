import { SmartImage } from "@/components/ui/smart-image";
import type { Highlight } from "@/lib/data/public";
import type { SiteSettingsRow } from "@/lib/database.types";

export function AboutSection({
  id,
  heading,
  settings,
  highlights,
}: {
  id: string;
  heading: string;
  settings: SiteSettingsRow;
  highlights: Highlight[];
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="reveal relative lg:col-span-5">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-surface-2 shadow-[var(--shadow-lift)]">
            <SmartImage
              src={settings.about_image_path}
              alt={`صورة من ${settings.cafe_name}`}
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="reveal">
            <h2 id={`${id}-title`} className="font-display text-3xl leading-tight sm:text-4xl">
              {settings.about_title || heading}
            </h2>
            {settings.about_body ? (
              <div className="mt-5 max-w-[60ch] space-y-4 text-lg leading-relaxed text-ink-2">
                {settings.about_body.split(/\n{2,}/).map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            ) : null}
          </div>

          {highlights.length ? (
            <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {highlights.map((h, i) => (
                <div key={i} className="reveal border-s-2 border-accent/50 ps-4">
                  <dt className="font-semibold text-ink">{h.title}</dt>
                  {h.body ? <dd className="mt-1 leading-relaxed text-ink-2">{h.body}</dd> : null}
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}
