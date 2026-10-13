import { Star } from "@phosphor-icons/react/ssr";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";

type Testimonial = { id: string; author_name: string; body: string; rating: number; is_sample: boolean };

export function Testimonials({ items }: { items: Testimonial[] }) {
  const hasSamples = items.some((t) => t.is_sample);

  return (
    <>
      {hasSamples ? (
        <p className="reveal mb-6 inline-flex rounded-full bg-surface-2 px-3 py-1 text-sm text-ink-2">
          آراء تجريبية لعرض التصميم، يمكن استبدالها من لوحة التحكم.
        </p>
      ) : null}
      {/* Three columns only when they fill evenly; otherwise two, so no row is left half empty. */}
      <ul className={cn("grid gap-4 sm:grid-cols-2", items.length % 3 === 0 && "lg:grid-cols-3")}>
        {items.map((t) => (
          <li key={t.id} className="reveal">
            <figure className="h-full rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-soft)] ring-1 ring-line/60">
              <div className="flex items-center justify-between gap-3">
                <span className="flex gap-0.5 text-accent" role="img" aria-label={`التقييم ${t.rating} من 5`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} weight={i < t.rating ? "fill" : "regular"} className={i < t.rating ? "size-4" : "size-4 opacity-35"} />
                  ))}
                </span>
                {t.is_sample ? <Badge tone="muted">مثال</Badge> : null}
              </div>
              <blockquote className="mt-4 text-lg leading-relaxed text-ink">
                <p>«{t.body}»</p>
              </blockquote>
              <figcaption className="mt-4 text-sm font-semibold text-ink-2">{t.author_name}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </>
  );
}
