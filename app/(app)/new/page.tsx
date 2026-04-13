import type { Metadata } from 'next';
import Link from 'next/link';
import { StudioHeader } from '@/components/studio-header';

export const metadata: Metadata = {
  title: 'New Project · AIDOS Studio',
};

export default function NewProjectPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <StudioHeader />
      <main className="mx-auto max-w-3xl px-8 py-10">
        <h1 className="text-4xl font-bold tracking-tight">New project</h1>
        <p className="mt-2 text-muted-foreground">
          Scaffold a new AIDeveloperOS-managed project.
        </p>
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
          <p className="text-sm">
            Wizard coming next. For now run in your terminal:
          </p>
          <pre className="mt-4 overflow-x-auto rounded-md bg-muted px-4 py-3 text-left font-mono text-xs">
            devos-wizard{'\n'}
            {/* or */}
            devos --adapter=nextjs --preset=startup-mvp --project=&quot;My App&quot;
          </pre>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 text-sm text-primary hover:underline"
          >
            ← Back to dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
