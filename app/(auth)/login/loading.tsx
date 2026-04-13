export default function AuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-sm">
        <div className="space-y-2">
          <div className="h-8 w-3/4 animate-pulse rounded bg-neutral-200" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-200" />
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="h-4 w-16 animate-pulse rounded bg-neutral-200" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-neutral-200" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 animate-pulse rounded bg-neutral-200" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-neutral-200" />
          </div>
          <div className="h-11 w-full animate-pulse rounded-lg bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}
