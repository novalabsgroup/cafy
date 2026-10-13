"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { requestPasswordReset, signIn, updatePassword, type AuthFormState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "./fields";

export function AuthCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="rise-in rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-lift)] ring-1 ring-line/70 sm:p-8">
          <h1 className="font-display text-2xl">{title}</h1>
          {description ? <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{description}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-sm text-ink-2">
          <Link href="/" className="hover:text-ink">
            العودة إلى الموقع
          </Link>
        </p>
      </div>
    </main>
  );
}

function FormMessage({ state }: { state: AuthFormState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-300">
        {state.error}
      </p>
    );
  }
  if (state.message) {
    return (
      <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
        {state.message}
      </p>
    );
  }
  return null;
}

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState(signIn, {});
  const linkError = params.get("error") === "link";

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      {linkError && !state.error ? (
        <FormMessage state={{ error: "الرابط غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً." }} />
      ) : null}
      <FormMessage state={state} />
      <Field label="البريد الإلكتروني">
        {(p) => (
          <TextInput
            {...p}
            name="email"
            type="email"
            dir="ltr"
            autoComplete="username"
            required
            defaultValue={state.email}
            className="text-left"
          />
        )}
      </Field>
      <Field label="كلمة المرور">
        {(p) => <TextInput {...p} name="password" type="password" dir="ltr" autoComplete="current-password" required className="text-left" />}
      </Field>
      <Button type="submit" size="lg" loading={pending} className="mt-2 w-full">
        تسجيل الدخول
      </Button>
      <Link href="/admin/forgot-password" className="text-center text-sm text-ink-2 hover:text-ink">
        نسيت كلمة المرور؟
      </Link>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, {});
  return (
    <form action={action} className="grid gap-4">
      <FormMessage state={state} />
      {!state.message ? (
        <>
          <Field label="البريد الإلكتروني">
            {(p) => (
              <TextInput {...p} name="email" type="email" dir="ltr" autoComplete="email" required defaultValue={state.email} className="text-left" />
            )}
          </Field>
          <Button type="submit" size="lg" loading={pending} className="w-full">
            إرسال رابط الاستعادة
          </Button>
        </>
      ) : null}
      <Link href="/admin/login" className="text-center text-sm text-ink-2 hover:text-ink">
        العودة إلى تسجيل الدخول
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, {});
  return (
    <form action={action} className="grid gap-4">
      <FormMessage state={state} />
      <Field label="كلمة المرور الجديدة" hint="10 أحرف على الأقل. استخدم عبارة طويلة يصعب تخمينها.">
        {(p) => <TextInput {...p} name="password" type="password" dir="ltr" autoComplete="new-password" minLength={10} required className="text-left" />}
      </Field>
      <Field label="تأكيد كلمة المرور">
        {(p) => <TextInput {...p} name="confirm" type="password" dir="ltr" autoComplete="new-password" minLength={10} required className="text-left" />}
      </Field>
      <Button type="submit" size="lg" loading={pending} className="w-full">
        حفظ كلمة المرور
      </Button>
    </form>
  );
}
