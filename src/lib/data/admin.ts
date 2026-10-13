import "server-only";
import type { AdminContext } from "@/lib/auth";
import type {
  BusinessHoursRow,
  CategoryRow,
  GalleryImageRow,
  PageSectionRow,
  ProductRow,
  SiteSettingsRow,
  TestimonialRow,
} from "@/lib/database.types";

// Reads for the dashboard. They use the signed-in admin's session (never the
// cache), so RLS returns drafts, hidden rows and archived products too.

function check<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Could not load ${what}: ${res.error.message}`);
  return res.data as T;
}

export type AdminCategory = CategoryRow & { product_count: number };

export async function getAdminCategories(ctx: AdminContext): Promise<AdminCategory[]> {
  const res = await ctx.supabase.from("categories").select("*, products(count)").order("sort_order");
  const rows = check(res, "categories") as (CategoryRow & { products: { count: number }[] })[];
  return rows.map(({ products, ...c }) => ({ ...c, product_count: products[0]?.count ?? 0 }));
}

export async function getAdminProducts(ctx: AdminContext): Promise<ProductRow[]> {
  const res = await ctx.supabase.from("products").select("*").order("sort_order");
  return check(res, "products");
}

export async function getAdminProduct(ctx: AdminContext, id: string): Promise<ProductRow | null> {
  const res = await ctx.supabase.from("products").select("*").eq("id", id).maybeSingle();
  return check(res, "product");
}

export async function getAdminSettings(ctx: AdminContext): Promise<SiteSettingsRow | null> {
  const res = await ctx.supabase.from("site_settings").select("*").limit(1).maybeSingle();
  return check(res, "settings");
}

export async function getAdminHours(ctx: AdminContext): Promise<BusinessHoursRow[]> {
  const res = await ctx.supabase.from("business_hours").select("*").order("day_of_week");
  return check(res, "hours");
}

export async function getAdminSections(ctx: AdminContext): Promise<PageSectionRow[]> {
  const res = await ctx.supabase.from("page_sections").select("*").order("sort_order");
  return check(res, "sections");
}

export async function getAdminGallery(ctx: AdminContext): Promise<GalleryImageRow[]> {
  const res = await ctx.supabase.from("gallery_images").select("*").order("sort_order");
  return check(res, "gallery");
}

export async function getAdminTestimonials(ctx: AdminContext): Promise<TestimonialRow[]> {
  const res = await ctx.supabase.from("testimonials").select("*").order("sort_order");
  return check(res, "testimonials");
}

export async function getDashboardCounts(ctx: AdminContext) {
  const count = async (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
    const r = await q;
    if (r.error) throw new Error(r.error.message);
    return r.count ?? 0;
  };
  const head = { count: "exact" as const, head: true };
  const [categories, products, published, unavailable, featured, drafts] = await Promise.all([
    count(ctx.supabase.from("categories").select("id", head)),
    count(ctx.supabase.from("products").select("id", head).neq("status", "archived")),
    count(ctx.supabase.from("products").select("id", head).eq("status", "published")),
    count(ctx.supabase.from("products").select("id", head).eq("status", "published").eq("is_available", false)),
    count(ctx.supabase.from("products").select("id", head).eq("status", "published").eq("is_featured", true)),
    count(ctx.supabase.from("products").select("id", head).eq("status", "draft")),
  ]);
  return { categories, products, published, unavailable, featured, drafts };
}
