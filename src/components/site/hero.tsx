import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/ssr";
import { SmartImage } from "@/components/ui/smart-image";
import { buttonClasses } from "@/components/ui/button";
import type { SiteSettingsRow } from "@/lib/database.types";

// Entrance is CSS-only (rise-in with staggered delays), so the hero is fully
// rendered in the first HTML and never waits for JavaScript. The photo is the
// LCP element: priority-loaded, no lazy loading.
export function Hero({ settings, showContactLink }: { settings: SiteSettingsRow; showContactLink: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[82svh] items-end overflow-hidden bg-night text-cream lg:min-h-[88svh]">
      <div className="absolute inset-0 -z-10 animate-[settle_1.6s_cubic-bezier(0.23,1,0.32,1)_both]">
        <SmartImage
          src={settings.hero_image_path}
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          quality={80}
          fallbackClassName="bg-night text-cream/30"
        />
      </div>
      {/* Readability scrim: strongest where the text sits (bottom, inline-start). */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(18_13_10/0.92)_0%,rgb(18_13_10/0.55)_45%,rgb(18_13_10/0.15)_100%)] lg:bg-[linear-gradient(to_left,rgb(18_13_10/0.85)_0%,rgb(18_13_10/0.45)_50%,rgb(18_13_10/0.05)_100%)]"
      />

      <div className="mx-auto w-full max-w-7xl px-4 pt-28 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-24">
        <div className="max-w-xl">
          {settings.hero_eyebrow ? (
            <p className="rise-in text-sm font-medium text-cream/75 [--base-delay:80ms]">{settings.hero_eyebrow}</p>
          ) : null}
          <h1
            id="hero-title"
            className="rise-in mt-3 font-display text-[2.6rem] leading-[1.15] text-balance [--base-delay:160ms] sm:text-6xl"
          >
            {settings.hero_title}
          </h1>
          {settings.hero_subtitle ? (
            <p className="rise-in mt-5 max-w-lg text-lg leading-relaxed text-cream/80 [--base-delay:260ms]">
              {settings.hero_subtitle}
            </p>
          ) : null}
          <div className="rise-in mt-8 flex flex-wrap items-center gap-3 [--base-delay:360ms]">
            <Link
              href="/menu"
              className={buttonClasses("light", "lg")}
            >
              استكشف المنيو
              <ArrowLeft weight="bold" className="size-4" />
            </Link>
            {showContactLink ? (
              <Link href="#contact" className={buttonClasses("ghost-light", "lg")}>
                الموقع وساعات العمل
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
