import type { SiteData } from "@/lib/data/public";
import type { NavLink } from "@/components/site/site-header";

/** Header/footer links; anchors only appear for sections the owner has made visible. */
export function navLinks(site: SiteData): NavLink[] {
  const visible = new Set(site.sections.map((s) => s.key));
  const links: NavLink[] = [{ href: "/", label: "الرئيسية" }];
  if (visible.has("about")) links.push({ href: "/#about", label: "من نحن" });
  if (visible.has("testimonials")) links.push({ href: "/#testimonials", label: "آراء العملاء" });
  if (visible.has("contact")) links.push({ href: "/#contact", label: "تواصل معنا" });
  return links;
}
