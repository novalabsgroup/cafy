"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured, SITE_URL } from "@/lib/env";
import { safeNextPath } from "@/lib/urls";

export type AuthFormState = { error?: string; message?: string; email?: string };

const credentials = z.object({
  email: z.email("أدخل بريداً إلكترونياً صحيحاً").max(254),
  password: z.string().min(1, "أدخل كلمة المرور").max(200),
});

export async function signIn(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "قاعدة البيانات غير مربوطة بعد." };

  const email = String(formData.get("email") ?? "").trim();
  const parsed = credentials.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  // Same message for unknown email and wrong password.
  if (error || !data.user) return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة.", email };

  const { data: member } = await supabase.from("admin_members").select("role").eq("user_id", data.user.id).maybeSingle();
  if (!member) {
    await supabase.auth.signOut();
    return { error: "هذا الحساب لا يملك صلاحية الإدارة.", email };
  }

  redirect(safeNextPath(String(formData.get("next") ?? "")));
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function requestPasswordReset(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "قاعدة البيانات غير مربوطة بعد." };
  const email = String(formData.get("email") ?? "").trim();
  const parsed = z.email().safeParse(email);
  if (!parsed.success) return { error: "أدخل بريداً إلكترونياً صحيحاً", email };

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${SITE_URL}/auth/confirm?next=/admin/reset-password`,
  });
  if (error && error.status === 429) {
    return { error: "طلبات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.", email };
  }
  // Never reveal whether the address has an account.
  return { message: "إذا كان البريد مسجلاً لدينا، فستصلك رسالة تحتوي رابط تعيين كلمة مرور جديدة خلال دقائق." };
}

const newPassword = z
  .object({
    password: z.string().min(10, "كلمة المرور يجب أن تكون 10 أحرف على الأقل").max(200),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { error: "كلمتا المرور غير متطابقتين", path: ["confirm"] });

export async function updatePassword(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = newPassword.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "انتهت صلاحية رابط الاستعادة. اطلب رابطاً جديداً." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "اختر كلمة مرور مختلفة عن الحالية."
          : error.code === "weak_password"
            ? "كلمة المرور ضعيفة. استخدم كلمة أطول تجمع أحرفاً وأرقاماً."
            : "تعذّر تحديث كلمة المرور. حاول مرة أخرى.",
    };
  }
  redirect("/admin");
}
