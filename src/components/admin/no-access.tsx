import { signOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

export function NoAccess({ email }: { email: string | null }) {
  return (
    <div className="mx-auto max-w-md rounded-[var(--radius-card)] bg-surface p-8 text-center ring-1 ring-line/70">
      <h1 className="font-display text-2xl">لا تملك صلاحية الوصول</h1>
      <p className="mt-2 text-ink-2">
        الحساب {email ? <bdi dir="ltr">{email}</bdi> : null} مسجّل، لكنه غير مضاف كمدير لهذا الموقع.
      </p>
      <form action={signOut} className="mt-6">
        <Button type="submit">تسجيل الخروج</Button>
      </form>
    </div>
  );
}
