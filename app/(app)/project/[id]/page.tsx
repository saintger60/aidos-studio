import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { findProject } from '@/application/services/project-service';
import { StudioHeader } from '@/components/studio-header';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = await findProject(id);
  return { title: project ? `${project.name} · DevOS Studio` : 'Project · DevOS Studio' };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params;
  const project = await findProject(id);

  if (!project) notFound();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StudioHeader />
      <main className="mx-auto max-w-5xl px-8 py-10">
        <Link
          href="/dashboard"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back
        </Link>

        <h1 className="mt-4 text-4xl font-bold tracking-tight">{project.name}</h1>
        <p className="mt-2 text-muted-foreground">{project.framework}</p>

        <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <MetricCard label="Violations" value={String(project.violations)} />
          <MetricCard
            label="Critical"
            value={String(project.criticalViolations)}
            tone={project.criticalViolations > 0 ? 'danger' : 'ok'}
          />
          <MetricCard label="Preset" value={project.preset} />
        </section>

        {project.migration && (
          <section className="mt-10 rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xl font-semibold">Migration progress</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {project.migration.completedTasks} of {project.migration.totalTasks} tasks completed
              across {project.migration.totalStories} stories.
            </p>
            {project.migration.nextStoryId && (
              <p className="mt-4 font-mono text-sm">
                Next: <span className="text-primary">{project.migration.nextStoryId}</span>
              </p>
            )}
          </section>
        )}

        <section className="mt-10 rounded-2xl border border-dashed border-border bg-card p-6 text-center text-muted-foreground">
          <p className="text-sm">
            Full project detail view (git history, protocol usage, metric charts, embedded
            terminal) is coming in the next sprint.
          </p>
        </section>
      </main>
    </div>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  tone?: 'ok' | 'danger';
}

function MetricCard({ label, value, tone = 'ok' }: MetricCardProps) {
  const accent = tone === 'danger' ? 'text-rose-500' : 'text-foreground';
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-2 text-3xl font-bold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}
