export default function Loading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-8 py-10">
        <div className="h-10 w-48 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        <div className="mt-3 h-5 w-72 animate-pulse rounded-md bg-muted/60 motion-reduce:animate-none" />
        <div className="mt-8 h-48 animate-pulse rounded-2xl bg-muted/40 motion-reduce:animate-none" />
      </div>
    </div>
  );
}
