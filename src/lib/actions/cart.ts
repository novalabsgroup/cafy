"use server";

import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/env";
import { cartRequestSchema, firstIssue, MAX_QUANTITY, type CartRequest } from "@/lib/validation/schemas";
import { priceCart, type PricedCart, type PricingProduct } from "@/lib/cart/pricing";

export type OrderSummary = PricedCart & {
  currency: string;
  cafeName: string;
  logoPath: string | null;
  tableNumber: string;
  orderNote: string;
  generatedAt: string;
};

export type ValidateCartResult = { ok: true; summary: OrderSummary } | { ok: false; error: string };

// Re-prices the guest's cart from the database. Nothing is stored: the result
// is a summary to show staff, not an order. Prices and availability come only
// from published rows readable by the anonymous role.
export async function validateCart(input: CartRequest): Promise<ValidateCartResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "الموقع غير مرتبط بقاعدة البيانات بعد." };

  const parsed = cartRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { items, tableNumber, orderNote } = parsed.data;

  const supabase = createPublicClient();
  const ids = [...new Set(items.map((i) => i.productId))];

  const [productsRes, settingsRes] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, image_path, price_minor, sale_price_minor, is_available")
      .in("id", ids),
    supabase.from("site_settings").select("cafe_name, logo_path, currency").limit(1).maybeSingle(),
  ]);

  if (productsRes.error || settingsRes.error || !settingsRes.data) {
    return { ok: false, error: "تعذّر التحقق من الأسعار الآن. حاول مرة أخرى بعد قليل." };
  }

  const products = new Map<string, PricingProduct>(productsRes.data.map((p) => [p.id, p]));
  const priced = priceCart(items, products, MAX_QUANTITY);

  return {
    ok: true,
    summary: {
      ...priced,
      currency: settingsRes.data.currency,
      cafeName: settingsRes.data.cafe_name,
      logoPath: settingsRes.data.logo_path,
      tableNumber,
      orderNote,
      generatedAt: new Date().toISOString(),
    },
  };
}
