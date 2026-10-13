// Shown instead of the site while Supabase isn't connected (see README).
export function SetupNotice() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-16">
      <h1 className="font-display text-3xl">الموقع بحاجة إلى ربط قاعدة البيانات</h1>
      <p className="mt-4 leading-relaxed text-ink-2">
        لم يتم ضبط متغيرات Supabase بعد، أو أن جدول الإعدادات فارغ. أضف القيم في ملف <code dir="ltr">.env.local</code>
        ثم شغّل ملفات الترحيل والبيانات الأولية كما هو موضح في README.
      </p>
      <pre dir="ltr" className="mt-6 overflow-x-auto rounded-2xl bg-surface-2 p-4 text-left text-sm">
{`NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}
      </pre>
    </main>
  );
}
