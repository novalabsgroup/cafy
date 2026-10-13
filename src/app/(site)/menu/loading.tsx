// Mirrors the menu layout so nothing jumps when the data arrives.
export default function MenuLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-16 pb-16 sm:px-6 lg:px-8 lg:pt-[72px]" aria-busy="true" aria-label="جارٍ تحميل المنيو">
      <div className="pt-6 pb-2 sm:pt-10">
        <div className="skeleton h-11 w-40 rounded-xl" />
        <div className="skeleton mt-3 h-5 w-72 max-w-full rounded-lg" />
      </div>
      <div className="skeleton mt-4 h-12 w-full rounded-full" />
      <div className="mt-3 flex gap-2 overflow-hidden">
        {[96, 112, 88, 104, 120].map((w, i) => (
          <div key={i} className="skeleton h-10 shrink-0 rounded-full" style={{ width: w }} />
        ))}
      </div>
      <div className="skeleton mt-8 h-8 w-48 rounded-lg" />
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex gap-3 rounded-[var(--radius-card)] bg-surface p-3 ring-1 ring-line/60 sm:flex-col sm:p-0">
            <div className="flex-1 space-y-2 p-1 sm:order-2 sm:p-4">
              <div className="skeleton h-5 w-2/3 rounded-md" />
              <div className="skeleton h-4 w-full rounded-md" />
              <div className="skeleton h-4 w-1/3 rounded-md" />
            </div>
            <div className="skeleton size-28 shrink-0 rounded-2xl sm:order-1 sm:aspect-[4/3] sm:size-auto sm:w-full sm:rounded-none sm:rounded-t-[var(--radius-card)]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
