import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/env";
import type {
  BusinessHoursRow,
  CategoryRow,
  GalleryImageRow,
  PageSectionRow,
  ProductRow,
  SiteSettingsRow,
  TestimonialRow,
} from "@/lib/database.types";

// Every public read goes through the anonymous client, so RLS guarantees only
// published / visible rows come back. Results are cached and tagged; every
// admin mutation calls updateTag(CONTENT_TAG) so the site updates immediately.
export const CONTENT_TAG = "site-content";

export type PublicProduct = Pick<
  ProductRow,
  | "id"
  | "category_id"
  | "name"
  | "short_description"
  | "description"
  | "image_path"
  | "price_minor"
  | "sale_price_minor"
  | "is_available"
  | "is_featured"
>;

export type MenuCategory = Pick<CategoryRow, "id" | "name" | "description" | "image_path"> & {
  products: PublicProduct[];
};

export type Highlight = { title: string; body: string };

export type SiteData = {
  settings: SiteSettingsRow;
  highlights: Highlight[];
  sections: Pick<PageSectionRow, "key" | "title" | "subtitle" | "sort_order">[];
  hours: Pick<BusinessHoursRow, "day_of_week" | "is_closed" | "opens_at" | "closes_at">[];
};

const PRODUCT_COLUMNS =
  "id, category_id, name, short_description, description, image_path, price_minor, sale_price_minor, is_available, is_featured";

function fail(what: string, error: { message: string }): never {
  throw new Error(`Could not load ${what}: ${error.message}`);
}

function parseHighlights(value: unknown): Highlight[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((h): h is Highlight => typeof h?.title === "string" && h.title.trim() !== "")
    .map((h) => ({ title: h.title, body: typeof h.body === "string" ? h.body : "" }));
}

/** Settings, visible home sections and opening hours. null = Supabase not configured yet. */
export async function getSiteData(): Promise<SiteData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  if (!isSupabaseConfigured()) return null;
  const supabase = createPublicClient();

  const [settings, sections, hours] = await Promise.all([
    supabase.from("site_settings").select("*").limit(1).maybeSingle(),
    supabase.from("page_sections").select("key, title, subtitle, sort_order").order("sort_order"),
    supabase.from("business_hours").select("day_of_week, is_closed, opens_at, closes_at"),
  ]);

  if (settings.error) fail("settings", settings.error);
  if (sections.error) fail("sections", sections.error);
  if (hours.error) fail("hours", hours.error);
  if (!settings.data) return null;

  return {
    settings: settings.data,
    highlights: parseHighlights(settings.data.about_highlights),
    sections: sections.data,
    hours: hours.data,
  };
}

/** Visible categories with their published products, both in admin-defined order. */
export async function getMenu(): Promise<MenuCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  if (!isSupabaseConfigured()) return [];
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("categories")
    .select(`id, name, description, image_path, products (${PRODUCT_COLUMNS}, sort_order)`)
    .order("sort_order")
    .order("sort_order", { referencedTable: "products" });

  if (error) fail("menu", error);

  type Row = Omit<MenuCategory, "products"> & { products: (PublicProduct & { sort_order: number })[] };
  return (data as unknown as Row[]).map((c) => ({
    ...c,
    // sort_order was only needed for ordering.
    products: c.products.map(({ sort_order, ...p }) => (void sort_order, p)),
  }));
}

export async function getFeaturedProducts(): Promise<PublicProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("is_featured", true)
    .order("sort_order")
    .limit(12);

  if (error) fail("featured products", error);
  return data;
}

export async function getGallery(): Promise<Pick<GalleryImageRow, "id" | "image_path" | "alt_text" | "caption">[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("gallery_images")
    .select("id, image_path, alt_text, caption")
    .order("sort_order")
    .limit(24);

  if (error) fail("gallery", error);
  return data;
}

export async function getTestimonials(): Promise<
  Pick<TestimonialRow, "id" | "author_name" | "body" | "rating" | "is_sample">[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("testimonials")
    .select("id, author_name, body, rating, is_sample")
    .order("sort_order")
    .limit(12);

  if (error) fail("testimonials", error);
  return data;
}
