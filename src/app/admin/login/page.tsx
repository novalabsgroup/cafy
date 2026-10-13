import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, LoginForm } from "@/components/admin/auth-forms";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default function LoginPage() {
  return (
    <AuthCard title="تسجيل الدخول" description="للمدراء فقط. لا يوجد تسجيل عام للحسابات.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
