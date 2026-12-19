export default function BookingLoading() {
  return (
    <div
      className="public-container flex-1 py-10 sm:py-14"
      aria-busy="true"
      aria-label="Loading booking form"
    >
      <div className="h-11 w-44 animate-pulse rounded-lg bg-secondary" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid gap-5 rounded-2xl border bg-card p-6 shadow-card">
          <div className="h-3 w-28 animate-pulse rounded bg-secondary" />
          <div className="h-10 w-2/3 animate-pulse rounded bg-secondary" />
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-20 animate-pulse rounded-xl bg-secondary/70" />
            ))}
          </div>
        </div>
        <div className="h-72 animate-pulse rounded-2xl border bg-card shadow-card" />
      </div>
    </div>
  );
}
