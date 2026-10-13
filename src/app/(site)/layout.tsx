import { getSiteData } from "@/lib/data/public";
import { navLinks } from "@/lib/data/nav";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { SetupNotice } from "@/components/site/setup-notice";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { MobileCartBar } from "@/components/cart/mobile-cart-bar";
import { ProductSheet } from "@/components/menu/product-sheet";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const site = await getSiteData();
  if (!site) return <SetupNotice />;

  const links = navLinks(site);
  const currency = site.settings.currency;

  return (
    <>
      <SiteHeader
        cafeName={site.settings.cafe_name}
        logoPath={site.settings.logo_path}
        links={links}
        overlayOnHome={Boolean(site.settings.hero_image_path)}
      />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter site={site} links={links} />
      <MobileCartBar currency={currency} />
      <CartDrawer currency={currency} />
      <ProductSheet currency={currency} />
    </>
  );
}
