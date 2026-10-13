"use server";

import { z } from "zod";
import { requireAdminAction, dbErrorMessage, type ActionResult } from "@/lib/auth";
import {
  aboutSettingsSchema,
  contactSettingsSchema,
  fieldErrors,
  firstIssue,
  galleryImageSchema,
  heroSettingsSchema,
  hoursSchema,
  identitySettingsSchema,
  sectionsSchema,
  seoSettingsSchema,
  testimonialSchema,
  uuidSchema,
} from "@/lib/validation/schemas";
import { publishChanges, removeUnusedMedia } from "./shared";

const invalidId = { ok: false as const, error: "معرّف غير صالح" };

// ---------------------------------------------------------------- gallery

export async function saveGalleryImage(
  id: string | null,
  input: z.input<typeof galleryImageSchema>,
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const { supabase } = auth.ctx;
  if (id !== null && !uuidSchema.safeParse(id).success) return invalidId;

  const parsed = galleryImageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  const row = { ...parsed.data, image_path: parsed.data.image_path! };

  if (id) {
    const { data: before } = await supabase.from("gallery_images").select("image_path").eq("id", id).maybeSingle();
    const { error } = await supabase.from("gallery_images").update(row).eq("id", id).select("id").single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
    if (before && before.image_path !== row.image_path) await removeUnusedMedia(auth.ctx, [before.image_path]);
    publishChanges();
    return { ok: true, data: { id } };
  }

  const { data: last } = await supabase
    .from("gallery_images")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await supabase
    .from("gallery_images")
    .insert({ ...row, sort_order: (last?.sort_order ?? 0) + 10 })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  publishChanges();
  return { ok: true, data: { id: data.id } };
}

export async function deleteGalleryImage(id: string): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  if (!uuidSchema.safeParse(id).success) return invalidId;

  const { data, error } = await auth.ctx.supabase.from("gallery_images").delete().eq("id", id).select("image_path").single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await removeUnusedMedia(auth.ctx, [data.image_path]);
  publishChanges();
  return { ok: true };
}

// ---------------------------------------------------------------- testimonials

export async function saveTestimonial(
  id: string | null,
  input: z.input<typeof testimonialSchema>,
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const { supabase } = auth.ctx;
  if (id !== null && !uuidSchema.safeParse(id).success) return invalidId;

  const parsed = testimonialSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };

  if (id) {
    const { error } = await supabase.from("testimonials").update(parsed.data).eq("id", id).select("id").single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
    publishChanges();
    return { ok: true, data: { id } };
  }

  const { data: last } = await supabase
    .from("testimonials")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await supabase
    .from("testimonials")
    .insert({ ...parsed.data, sort_order: (last?.sort_order ?? 0) + 10 })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  publishChanges();
  return { ok: true, data: { id: data.id } };
}

export async function setContentVisibility(
  table: "gallery_images" | "testimonials",
  id: string,
  isVisible: boolean,
): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  if (table !== "gallery_images" && table !== "testimonials") return { ok: false, error: "جدول غير معروف" };
  if (!uuidSchema.safeParse(id).success) return invalidId;

  const { error } = await auth.ctx.supabase
    .from(table)
    .update({ is_visible: isVisible === true })
    .eq("id", id)
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  publishChanges();
  return { ok: true };
}

export async function deleteTestimonial(id: string): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  if (!uuidSchema.safeParse(id).success) return invalidId;

  const { error } = await auth.ctx.supabase.from("testimonials").delete().eq("id", id).select("id").single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  publishChanges();
  return { ok: true };
}

// ---------------------------------------------------------------- settings

const SETTINGS_GROUPS = {
  identity: identitySettingsSchema,
  hero: heroSettingsSchema,
  about: aboutSettingsSchema,
  contact: contactSettingsSchema,
  seo: seoSettingsSchema,
} as const;

export type SettingsGroup = keyof typeof SETTINGS_GROUPS;

const IMAGE_FIELDS = ["logo_path", "favicon_path", "hero_image_path", "about_image_path", "og_image_path"] as const;

export async function saveSettings(group: SettingsGroup, input: unknown): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const { supabase } = auth.ctx;

  const schema = SETTINGS_GROUPS[group];
  if (!schema) return { ok: false, error: "مجموعة إعدادات غير معروفة" };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };

  const { data: before, error: readError } = await supabase.from("site_settings").select("*").limit(1).single();
  if (readError) return { ok: false, error: dbErrorMessage(readError) };

  const { error } = await supabase.from("site_settings").update(parsed.data).eq("id", before.id).select("id").single();
  if (error) return { ok: false, error: dbErrorMessage(error) };

  // Old images that were replaced in this save.
  const data = parsed.data as Record<string, unknown>;
  const replaced = IMAGE_FIELDS.filter((f) => f in data && data[f] !== before[f]).map((f) => before[f]);
  await removeUnusedMedia(auth.ctx, replaced);

  publishChanges();
  return { ok: true };
}

export async function saveBusinessHours(input: z.input<typeof hoursSchema>): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const parsed = hoursSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  if (new Set(parsed.data.map((d) => d.day_of_week)).size !== 7) return { ok: false, error: "أيام مكررة" };

  for (const day of parsed.data) {
    const { error } = await auth.ctx.supabase
      .from("business_hours")
      .update({
        is_closed: day.is_closed,
        opens_at: day.is_closed ? null : day.opens_at,
        closes_at: day.is_closed ? null : day.closes_at,
      })
      .eq("day_of_week", day.day_of_week)
      .select("id")
      .single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
  }
  publishChanges();
  return { ok: true };
}

export async function savePageSections(input: z.input<typeof sectionsSchema>): Promise<ActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;
  const parsed = sectionsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  if (new Set(parsed.data.map((s) => s.key)).size !== parsed.data.length) return { ok: false, error: "أقسام مكررة" };

  // The array order is the display order.
  for (const [i, section] of parsed.data.entries()) {
    const { error } = await auth.ctx.supabase
      .from("page_sections")
      .update({ title: section.title, subtitle: section.subtitle, is_visible: section.is_visible, sort_order: (i + 1) * 10 })
      .eq("key", section.key)
      .select("id")
      .single();
    if (error) return { ok: false, error: dbErrorMessage(error) };
  }
  publishChanges();
  return { ok: true };
}
