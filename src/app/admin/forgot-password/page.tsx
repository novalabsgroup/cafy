import type { Metadata } from "next";
import { AuthCard, ForgotPasswordForm } from "@/components/admin/auth-forms";

export const metadata: Metadata = { title: "استعادة كلمة المرور" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="استعادة كلمة المرور" description="أدخل بريد حساب الإدارة وسنرسل لك رابطاً لتعيين كلمة مرور جديدة.">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
