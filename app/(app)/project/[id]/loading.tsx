export default function Loading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-8 py-10">
        <div className="h-4 w-20 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="mt-4 h-12 w-64 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        <div className="mt-2 h-5 w-48 animate-pulse rounded-md bg-muted/60 motion-reduce:animate-none" />
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-muted/40 motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
