"use server";

import { z } from "zod";
import { requireAdminAction, dbErrorMessage, type ActionResult, type AdminContext } from "@/lib/auth";
import {
  categorySchema,
  fieldErrors,
  firstIssue,
  productSchema,
  uuidSchema,
  type ProductInput,
} from "@/lib/validation/schemas";
import { parseMoneyInput } from "@/lib/money";
import { publishChanges, removeUnusedMedia } from "./shared";

const invalidId = { ok: false as const, error: "معرّف غير صالح" };

// ---------------------------------------------------------------- categories

export async function saveCategory(
  id: string | null,
  input: z.input<typeof categorySchema>,
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const { supabase } = auth.ctx;

  if (id !== null && !uuidSchema.safeParse(id).success) return invalidId;
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };

  let previousImage: string | null = null;
  let savedId: string;

  if (id) {
    const { data: before } = await supabase.from("categories").select("image_path").eq("id", id).maybeSingle();
    previousImage = before?.image_path ?? null;
    const { error } = await supabase.from("categories").update(parsed.data).eq("id", id).select("id").single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
    savedId = id;
  } else {
    // New categories go to the end of the list.
    const { data: last } = await supabase
      .from("categories")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("categories")
      .insert({ ...parsed.data, sort_order: (last?.sort_order ?? 0) + 10 })
      .select("id")
      .single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
    savedId = data.id;
  }

  if (previousImage && previousImage !== parsed.data.image_path) await removeUnusedMedia(auth.ctx, [previousImage]);
  publishChanges();
  return { ok: true, data: { id: savedId } };
}

export async function setCategoryVisibility(id: string, isVisible: boolean): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  if (!uuidSchema.safeParse(id).success) return invalidId;

  const { error } = await auth.ctx.supabase
    .from("categories")
    .update({ is_visible: isVisible === true })
    .eq("id", id)
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  publishChanges();
  return { ok: true };
}

const deleteCategoryInput = z.object({
  id: uuidSchema,
  products: z.enum(["none", "move", "delete"]),
  targetId: uuidSchema.nullable(),
});

export async function deleteCategory(input: z.input<typeof deleteCategoryInput>): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const parsed = deleteCategoryInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  // One transaction in the database: move or delete the products, then the category.
  const { data: images, error } = await auth.ctx.supabase.rpc("delete_category", {
    p_id: parsed.data.id,
    p_products_action: parsed.data.products,
    p_target_id: parsed.data.targetId,
  });
  if (error) {
    if (error.code === "23503") {
      return { ok: false, error: "القسم يحتوي منتجات. انقلها إلى قسم آخر أو احذفها أولاً." };
    }
    return { ok: false, error: dbErrorMessage(error) };
  }

  await removeUnusedMedia(auth.ctx, images ?? []);
  publishChanges();
  return { ok: true };
}

// ---------------------------------------------------------------- products

async function currentCurrency(supabase: AdminContext["supabase"]) {
  const { data } = await supabase.from("site_settings").select("currency").limit(1).maybeSingle();
  return data?.currency ?? "TRY";
}

async function nextProductSortOrder(supabase: AdminContext["supabase"], categoryId: string) {
  const { data } = await supabase
    .from("products")
    .select("sort_order")
    .eq("category_id", categoryId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.sort_order ?? 0) + 10;
}

export async function saveProduct(id: string | null, input: ProductInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const { supabase } = auth.ctx;

  if (id !== null && !uuidSchema.safeParse(id).success) return invalidId;
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };

  // Prices are entered in the café currency and stored as integer minor units.
  const currency = await currentCurrency(supabase);
  const price = parseMoneyInput(parsed.data.price, currency);
  if (price === null) {
    return { ok: false, error: "السعر غير صالح", fieldErrors: { price: "أدخل سعراً صحيحاً، مثل 140 أو 140.50" } };
  }
  let sale: number | null = null;
  if (parsed.data.sale_price.trim()) {
    sale = parseMoneyInput(parsed.data.sale_price, currency);
    if (sale === null) return { ok: false, error: "سعر الخصم غير صالح", fieldErrors: { sale_price: "أدخل سعراً صحيحاً" } };
    if (sale >= price) {
      return {
        ok: false,
        error: "سعر الخصم يجب أن يكون أقل من السعر الأساسي",
        fieldErrors: { sale_price: "يجب أن يكون أقل من السعر الأساسي" },
      };
    }
  }

  const row = {
    category_id: parsed.data.category_id,
    name: parsed.data.name,
    short_description: parsed.data.short_description,
    description: parsed.data.description,
    image_path: parsed.data.image_path,
    status: parsed.data.status,
    is_available: parsed.data.is_available,
    is_featured: parsed.data.is_featured,
    price_minor: price,
    sale_price_minor: sale,
  };

  let previousImage: string | null = null;
  let savedId: string;

  if (id) {
    const { data: before } = await supabase.from("products").select("image_path, category_id").eq("id", id).maybeSingle();
    if (!before) return { ok: false, error: "المنتج غير موجود، ربما حُذف للتو." };
    previousImage = before.image_path;
    // Moving to another category appends it to the end of that category.
    const sortPatch =
      before.category_id !== row.category_id ? { sort_order: await nextProductSortOrder(supabase, row.category_id) } : {};
    const { error } = await supabase.from("products").update({ ...row, ...sortPatch }).eq("id", id).select("id").single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
    savedId = id;
  } else {
    const { data, error } = await supabase
      .from("products")
      .insert({ ...row, sort_order: await nextProductSortOrder(supabase, row.category_id) })
      .select("id")
      .single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
    savedId = data.id;
  }

  if (previousImage && previousImage !== row.image_path) await removeUnusedMedia(auth.ctx, [previousImage]);
  publishChanges();
  return { ok: true, data: { id: savedId } };
}

const productFlags = z
  .object({
    is_available: z.boolean().optional(),
    is_featured: z.boolean().optional(),
    status: z.enum(["draft", "published", "archived"]).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0);

export async function updateProductFlags(id: string, flags: z.input<typeof productFlags>): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  if (!uuidSchema.safeParse(id).success) return invalidId;
  const parsed = productFlags.safeParse(flags);
  if (!parsed.success) return { ok: false, error: "قيمة غير صالحة" };

  const { error } = await auth.ctx.supabase.from("products").update(parsed.data).eq("id", id).select("id").single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  publishChanges();
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  if (!uuidSchema.safeParse(id).success) return invalidId;

  const { data, error } = await auth.ctx.supabase.from("products").delete().eq("id", id).select("image_path").single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await removeUnusedMedia(auth.ctx, [data.image_path]);
  publishChanges();
  return { ok: true };
}

// ---------------------------------------------------------------- ordering

const reorderInput = z.object({
  table: z.enum(["categories", "products", "gallery_images", "testimonials", "page_sections"]),
  ids: z.array(uuidSchema).min(1).max(500),
});

export async function reorderItems(
  table: z.input<typeof reorderInput>["table"],
  ids: string[],
): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const parsed = reorderInput.safeParse({ table, ids });
  if (!parsed.success) return { ok: false, error: "ترتيب غير صالح" };

  const { error } = await auth.ctx.supabase.rpc("reorder_items", {
    p_table: parsed.data.table,
    p_ids: parsed.data.ids,
  });
  if (error) return { ok: false, error: dbErrorMessage(error) };
  publishChanges();
  return { ok: true };
}
