import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export type AdminContext = {
  supabase: Awaited<ReturnType<typeof createServerSupabase>>;
  user: { id: string; email: string | null };
  role: "owner" | "admin";
};

type Lookup =
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "forbidden"; email: string | null }
  | { status: "admin"; ctx: AdminContext };

// Admin status comes only from public.admin_members, which users cannot write
// (see supabase/migrations). Never from user_metadata. Memoised per request.
export const lookupAdmin = cache(async (): Promise<Lookup> => {
  // Always a request-time check, even before Supabase is configured, so no
  // admin page is ever prerendered with a baked-in result.
  await connection();
  if (!isSupabaseConfigured()) return { status: "unconfigured" };
  const supabase = await createServerSupabase();

  // getUser() asks the Auth server to validate the session; it can't be spoofed by a cookie.
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { status: "signed-out" };

  const { data: member } = await supabase
    .from("admin_members")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (!member) return { status: "forbidden", email: data.user.email ?? null };
  return {
    status: "admin",
    ctx: { supabase, user: { id: data.user.id, email: data.user.email ?? null }, role: member.role },
  };
});

/** For admin pages: signed-out users go to the login page. */
export async function requireAdminPage(): Promise<AdminContext | { forbidden: true; email: string | null }> {
  const result = await lookupAdmin();
  if (result.status === "admin") return result.ctx;
  if (result.status === "forbidden") return { forbidden: true, email: result.email };
  redirect("/admin/login");
}

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T }))
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** For server actions: returns an error result instead of redirecting. */
export async function requireAdminAction(): Promise<{ ok: true; ctx: AdminContext } | { ok: false; error: string }> {
  const result = await lookupAdmin();
  if (result.status === "admin") return { ok: true, ctx: result.ctx };
  if (result.status === "unconfigured") return { ok: false, error: "قاعدة البيانات غير مربوطة." };
  if (result.status === "signed-out") return { ok: false, error: "انتهت الجلسة. سجّل الدخول مرة أخرى." };
  return { ok: false, error: "لا تملك صلاحية تنفيذ هذا الإجراء." };
}

/** Turns a PostgREST/Postgres error into a message an owner can act on. Never leaks internals. */
export function dbErrorMessage(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return "حدث خطأ غير متوقع.";
  switch (error.code) {
    case "42501":
      return "لا تملك صلاحية تنفيذ هذا الإجراء.";
    case "23503":
      return "لا يمكن الحذف لوجود عناصر مرتبطة به.";
    case "23505":
      return "هذا العنصر موجود مسبقاً.";
    case "23514":
      return "بعض القيم غير مقبولة. تحقق من الحقول وحاول مجدداً.";
    case "P0002":
      return "العنصر غير موجود، ربما حُذف للتو.";
    case "PGRST116":
      return "العنصر غير موجود أو لا تملك صلاحية تعديله.";
    default:
      console.error("[db]", error.code, error.message);
      return "تعذّر حفظ التغييرات. حاول مرة أخرى.";
  }
}
