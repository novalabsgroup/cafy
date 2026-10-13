// Shown instantly while an admin page's data streams in, so moving between
// dashboard sections never waits on the server before giving feedback.
export function AdminPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="جارٍ التحميل">
      <div className="skeleton h-9 w-48 rounded-lg" />
      <div className="skeleton mt-3 h-5 w-72 max-w-full rounded-md" />
      <div className="mt-8 grid gap-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-16 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
