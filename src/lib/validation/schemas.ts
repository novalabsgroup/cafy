import { z } from "zod";
import { isSafeHttpUrl } from "@/lib/urls";
import { CURRENCY_CODES } from "@/lib/money";
import { THEME_IDS } from "@/lib/theme";

// Shared by forms (instant feedback) and server actions (the real gate).
// Limits mirror the CHECK constraints in supabase/migrations.

const requiredText = (max: number, label: string) =>
  z
    .string({ error: `${label} مطلوب` })
    .trim()
    .min(1, `${label} مطلوب`)
    .max(max, `${label} يجب ألا يتجاوز ${max} حرفاً`);

/** Empty strings become null so the column is cleared rather than set to "". */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} يجب ألا يتجاوز ${max} حرفاً`)
    .nullish()
    .transform((v) => (v ? v : null));

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || isSafeHttpUrl(v), `${label}: أدخل رابطاً كاملاً يبدأ بـ https://`);

const optionalPhone = (label: string) =>
  z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^\+?[0-9 ()-]{5,24}$/.test(v), `${label}: رقم غير صالح`);

export const imageRefSchema = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine(
    (v) =>
      v === null ||
      (v.length <= 1024 &&
        ((/^[a-z0-9][a-z0-9/_.-]*\.(webp|jpe?g|png|avif)$/.test(v) && !v.includes("..")) ||
          /^https:\/\/[^\s/@]+\/\S*$/i.test(v))),
    "مرجع صورة غير صالح",
  );

export const uuidSchema = z.uuid("معرّف غير صالح");

// ---------------------------------------------------------------- cart

export const MAX_CART_LINES = 40;
export const MAX_QUANTITY = 50;

export const cartRequestSchema = z.object({
  items: z
    .array(
      z.object({
        productId: uuidSchema,
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
        note: z.string().trim().max(140).optional().default(""),
        // What the guest saw when adding. Used only to detect changes, never to price.
        seenUnitPriceMinor: z.number().int().min(0).optional(),
      }),
    )
    .min(1, "السلة فارغة")
    .max(MAX_CART_LINES),
  tableNumber: z.string().trim().max(12).optional().default(""),
  orderNote: z.string().trim().max(300).optional().default(""),
});

export type CartRequest = z.input<typeof cartRequestSchema>;

// ---------------------------------------------------------------- menu

export const categorySchema = z.object({
  name: requiredText(80, "اسم القسم"),
  description: optionalText(500, "الوصف"),
  image_path: imageRefSchema,
  is_visible: z.boolean(),
});

export const productStatusSchema = z.enum(["draft", "published", "archived"]);

export const productSchema = z.object({
  category_id: uuidSchema,
  name: requiredText(120, "اسم المنتج"),
  short_description: optionalText(200, "الوصف المختصر"),
  description: optionalText(2000, "الوصف الكامل"),
  image_path: imageRefSchema,
  // Entered as text in the café currency; converted to minor units on the server.
  price: z.string().trim().min(1, "السعر مطلوب"),
  sale_price: z.string().trim().optional().default(""),
  status: productStatusSchema,
  is_available: z.boolean(),
  is_featured: z.boolean(),
});

export type ProductInput = z.input<typeof productSchema>;

// ---------------------------------------------------------------- content

export const testimonialSchema = z.object({
  author_name: requiredText(80, "اسم العميل"),
  body: requiredText(600, "نص الرأي"),
  rating: z.number().int().min(1, "التقييم من 1 إلى 5").max(5, "التقييم من 1 إلى 5"),
  is_visible: z.boolean(),
  is_sample: z.boolean(),
});

export const galleryImageSchema = z.object({
  image_path: imageRefSchema.refine((v) => v !== null, "الصورة مطلوبة"),
  alt_text: requiredText(200, "وصف الصورة"),
  caption: optionalText(200, "التعليق"),
  is_visible: z.boolean(),
});

// ---------------------------------------------------------------- settings

export const highlightSchema = z.object({
  title: requiredText(60, "عنوان الميزة"),
  body: optionalText(200, "وصف الميزة").transform((v) => v ?? ""),
});

export const identitySettingsSchema = z.object({
  cafe_name: requiredText(80, "اسم الكافيه"),
  tagline: optionalText(160, "الشعار النصي"),
  logo_path: imageRefSchema,
  favicon_path: imageRefSchema,
  currency: z.enum(CURRENCY_CODES as [string, ...string[]], "عملة غير مدعومة"),
  theme: z.enum(THEME_IDS, "نمط ألوان غير معروف"),
});

export const heroSettingsSchema = z.object({
  hero_eyebrow: optionalText(80, "العنوان الصغير"),
  hero_title: requiredText(120, "العنوان الرئيسي"),
  hero_subtitle: optionalText(300, "الوصف"),
  hero_image_path: imageRefSchema,
});

export const aboutSettingsSchema = z.object({
  about_title: optionalText(120, "العنوان"),
  about_body: optionalText(3000, "النص"),
  about_image_path: imageRefSchema,
  about_highlights: z.array(highlightSchema).max(6, "ست نقاط كحد أقصى"),
});

export const contactSettingsSchema = z.object({
  phone: optionalPhone("الهاتف"),
  whatsapp: optionalPhone("واتساب"),
  email: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || (v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)), "بريد إلكتروني غير صالح"),
  address: optionalText(300, "العنوان"),
  maps_url: optionalUrl("رابط الخرائط"),
  instagram_url: optionalUrl("Instagram"),
  facebook_url: optionalUrl("Facebook"),
  tiktok_url: optionalUrl("TikTok"),
  x_url: optionalUrl("X"),
  youtube_url: optionalUrl("YouTube"),
  snapchat_url: optionalUrl("Snapchat"),
  footer_text: optionalText(300, "نص الفوتر"),
});

export const seoSettingsSchema = z.object({
  seo_title: optionalText(70, "عنوان SEO"),
  seo_description: optionalText(200, "وصف SEO"),
  og_image_path: imageRefSchema,
});

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:00)?$/, "وقت غير صالح")
  .nullish()
  .transform((v) => (v ? v.slice(0, 5) : null));

export const hoursSchema = z
  .array(
    z
      .object({
        day_of_week: z.number().int().min(0).max(6),
        is_closed: z.boolean(),
        opens_at: timeSchema,
        closes_at: timeSchema,
      })
      .refine((d) => d.is_closed || (d.opens_at && d.closes_at && d.opens_at !== d.closes_at), {
        error: "حدد وقتي الفتح والإغلاق، أو علّم اليوم كمغلق",
        path: ["opens_at"],
      }),
  )
  .length(7);

export const sectionsSchema = z
  .array(
    z.object({
      key: z.enum(["featured", "about", "gallery", "testimonials", "contact"]),
      title: optionalText(120, "عنوان القسم"),
      subtitle: optionalText(300, "الوصف"),
      is_visible: z.boolean(),
    }),
  )
  .length(5);

export const SECTION_LABELS: Record<string, string> = {
  featured: "المنتجات المميزة",
  about: "من نحن",
  gallery: "معرض الصور",
  testimonials: "آراء العملاء",
  contact: "التواصل وساعات العمل",
};

/** First error message, for toasts. */
export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "البيانات غير صالحة";
}

/** { field: message } for inline form errors. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
