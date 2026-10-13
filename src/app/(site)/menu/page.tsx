import type { Metadata } from "next";
import { getMenu, getSiteData } from "@/lib/data/public";
import { MenuBrowser } from "@/components/menu/menu-browser";

export const metadata: Metadata = {
  title: "المنيو",
  description: "تصفح المشروبات والحلويات والوجبات الخفيفة، وأضف ما يعجبك إلى السلة.",
};

export default async function MenuPage() {
  const [site, menu] = await Promise.all([getSiteData(), getMenu()]);
  if (!site) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-16 pb-16 sm:px-6 lg:px-8 lg:pt-[72px]">
      <header className="pt-6 pb-2 sm:pt-10">
        <h1 className="rise-in font-display text-4xl sm:text-5xl">المنيو</h1>
        <p className="rise-in mt-2 text-ink-2 [--base-delay:80ms]">
          اختر ما يعجبك وأضفه إلى السلة، ثم اعرض الملخص على الموظف.
        </p>
      </header>
      <MenuBrowser categories={menu} currency={site.settings.currency} />
    </div>
  );
}
