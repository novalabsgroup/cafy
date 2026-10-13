"use client";

import { Button } from "@/components/ui/button";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-6 pt-20 text-center">
      <h1 className="font-display text-2xl">حدث خطأ أثناء تحميل الصفحة</h1>
      <p className="mt-2 text-ink-2">قد يكون الاتصال بقاعدة البيانات متقطعاً. حاول مرة أخرى بعد لحظات.</p>
      <Button className="mt-6" onClick={reset}>
        إعادة المحاولة
      </Button>
    </div>
  );
}
