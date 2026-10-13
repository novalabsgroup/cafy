import type { Metadata } from "next";
import { AuthCard, ResetPasswordForm } from "@/components/admin/auth-forms";

export const metadata: Metadata = { title: "كلمة مرور جديدة" };

// Reached from the recovery email via /auth/confirm, which signs the user in.
// The proxy sends visitors without a session back to the login page.
export default function ResetPasswordPage() {
  return (
    <AuthCard title="تعيين كلمة مرور جديدة">
      <ResetPasswordForm />
    </AuthCard>
  );
}
