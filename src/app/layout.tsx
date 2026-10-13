import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Reem_Kufi } from "next/font/google";
import { getSiteData, type SiteData } from "@/lib/data/public";
import { getTheme, themeCss } from "@/lib/theme";
import { mediaUrl } from "@/lib/media";
import { SITE_URL } from "@/lib/env";
import { Providers } from "./providers";
import "./globals.css";

const body = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const heading = Reem_Kufi({
  subsets: ["arabic", "latin"],
  variable: "--font-heading",
  display: "swap",
});

// A database hiccup must not take the whole site down with it: fall back to
// the default theme and generic metadata, and let each page handle its data.
async function loadSite(): Promise<SiteData | null> {
  try {
    return await getSiteData();
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const site = await loadSite();
  const s = site?.settings;
  const name = s?.cafe_name ?? "كافيه";
  const title = s?.seo_title || name;
  const description = s?.seo_description || s?.tagline || undefined;
  const ogImage = mediaUrl(s?.og_image_path) ?? mediaUrl(s?.hero_image_path);
  const favicon = mediaUrl(s?.favicon_path);

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${name}` },
    description,
    applicationName: name,
    openGraph: {
      type: "website",
      locale: "ar",
      siteName: name,
      title,
      description,
      images: ogImage ? [{ url: ogImage, width: 1200, height: 630 }] : undefined,
    },
    twitter: { card: ogImage ? "summary_large_image" : "summary", title, description },
    icons: favicon ? { icon: favicon, apple: favicon } : undefined,
    formatDetection: { telephone: false },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const site = await loadSite();
  const theme = getTheme(site?.settings.theme);
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: theme.light.bg },
      { media: "(prefers-color-scheme: dark)", color: theme.dark.bg },
    ],
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const site = await loadSite();

  return (
    <html lang="ar" dir="rtl" className={`${body.variable} ${heading.variable}`} suppressHydrationWarning>
      <head>
        {/* Generated from a fixed preset table, never from free-form input. */}
        <style id="theme-tokens" dangerouslySetInnerHTML={{ __html: themeCss(site?.settings.theme) }} />
      </head>
      <body className="min-h-dvh bg-bg text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
