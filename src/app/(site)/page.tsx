import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/ssr";
import { getFeaturedProducts, getGallery, getSiteData, getTestimonials } from "@/lib/data/public";
import { Hero } from "@/components/site/hero";
import { SectionHeading } from "@/components/site/section-heading";
import { FeaturedCarousel } from "@/components/site/featured-carousel";
import { AboutSection } from "@/components/site/about-section";
import { Gallery } from "@/components/site/gallery";
import { Testimonials } from "@/components/site/testimonials";
import { ContactSection } from "@/components/site/contact-section";
import { buttonClasses } from "@/components/ui/button";
import { SECTION_LABELS } from "@/lib/validation/schemas";

export default async function HomePage() {
  const [site, featured, gallery, testimonials] = await Promise.all([
    getSiteData(),
    getFeaturedProducts(),
    getGallery(),
    getTestimonials(),
  ]);
  if (!site) return null;

  const s = site.settings;
  const visible = new Set(site.sections.map((x) => x.key));

  // Sections render in the order (and with the headings) set in the dashboard.
  const blocks = site.sections.map((section) => {
    const title = section.title || SECTION_LABELS[section.key];
    switch (section.key) {
      case "featured":
        if (!featured.length) return null;
        return (
          <section key="featured" id="featured" aria-labelledby="featured-title" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <SectionHeading id="featured-title" title={title} subtitle={section.subtitle} className="mb-10" />
            <FeaturedCarousel products={featured} currency={s.currency} />
            <Link href="/menu" className={buttonClasses("secondary", "md", "reveal mt-8")}>
              المنيو الكامل
              <ArrowLeft className="size-4" />
            </Link>
          </section>
        );
      case "about":
        return <AboutSection key="about" id="about" heading={title} settings={s} highlights={site.highlights} />;
      case "gallery":
        if (!gallery.length) return null;
        return (
          <section key="gallery" id="gallery" aria-label={title} className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <SectionHeading title={title} subtitle={section.subtitle} className="mb-10" />
            <Gallery images={gallery} />
          </section>
        );
      case "testimonials":
        if (!testimonials.length) return null;
        return (
          <section key="testimonials" id="testimonials" aria-label={title} className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <SectionHeading title={title} subtitle={section.subtitle} className="mb-8" />
            <Testimonials items={testimonials} />
          </section>
        );
      case "contact":
        return <ContactSection key="contact" id="contact" heading={title} subtitle={section.subtitle} site={site} />;
      default:
        return null;
    }
  });

  return (
    <>
      <Hero settings={s} showContactLink={visible.has("contact")} />
      {blocks}
    </>
  );
}
