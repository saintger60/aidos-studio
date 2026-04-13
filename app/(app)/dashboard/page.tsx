import type { Metadata } from 'next';
import Link from 'next/link';

import { listProjects } from '@/application/services/project-service';
import { ProjectCard } from '@/components/project-card';
import { CommandPalette } from '@/components/command-palette';
import { StudioHeader } from '@/components/studio-header';

export const metadata: Metadata = {
  title: 'AIDOS Studio',
};

// Server Component — reads local AIDeveloperOS state via the application layer.
// No client-side fetching needed; the data source is the local daemon +
// filesystem scan wrapped by listProjects().
export default async function DashboardPage() {
  const projects = await listProjects();

  const totals = {
    all: projects.length,
    healthy: projects.filter((p) => p.violations === 0).length,
    warning: projects.filter((p) => p.violations > 0 && p.violations < 20).length,
    critical: projects.filter((p) => p.violations >= 20).length,
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StudioHeader />

      <main className="mx-auto max-w-7xl px-8 py-10">
        <section className="mb-10">
          <h1 className="text-5xl font-bold tracking-tight">Your projects</h1>
          <p className="mt-2 text-muted-foreground text-lg">
            {totals.all} projects managed by AIDeveloperOS · {totals.healthy} healthy ·{' '}
            {totals.warning} warning · {totals.critical} critical
          </p>

          <div className="mt-6 flex gap-3">
            <Link
              href="/new"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span aria-hidden="true">+</span> New project
            </Link>
            <Link
              href="/adopt"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span aria-hidden="true">↓</span> Adopt existing
            </Link>
          </div>
        </section>

        {projects.length === 0 ? (
          <EmptyState />
        ) : (
          <section
            className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
            aria-label="Project grid"
          >
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </section>
        )}
      </main>

      <CommandPalette projects={projects} />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="mt-16 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-16 text-center">
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-muted-foreground"
        aria-hidden="true"
      >
        <rect x="16" y="24" width="64" height="56" rx="6" />
        <path d="M16 36 h64" />
        <circle cx="24" cy="30" r="1.5" fill="currentColor" />
        <circle cx="30" cy="30" r="1.5" fill="currentColor" />
        <circle cx="36" cy="30" r="1.5" fill="currentColor" />
        <path d="M32 52 l8 8 l16 -16" />
      </svg>
      <h2 className="mt-6 text-2xl font-semibold">A clean slate</h2>
      <p className="mt-2 max-w-md text-muted-foreground">
        Tell AIDeveloperOS what you want to build or adopt an existing project to get
        started. The command palette (⌘K) is always a keystroke away.
      </p>
      <div className="mt-6 rounded-lg border border-border bg-muted/40 px-4 py-2 font-mono text-xs text-muted-foreground">
        ⌘K → &quot;ben bir proje başlatmak istiyorum&quot;
      </div>
    </div>
  );
}
