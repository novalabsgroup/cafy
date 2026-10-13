import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="font-display text-7xl text-accent">404</p>
      <h1 className="mt-4 font-display text-2xl">الصفحة غير موجودة</h1>
      <p className="mt-2 text-ink-2">ربما تغيّر الرابط أو حُذفت الصفحة.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className={buttonClasses("secondary")}>
          الرئيسية
        </Link>
        <Link href="/menu" className={buttonClasses("primary")}>
          المنيو
        </Link>
      </div>
    </main>
  );
}
