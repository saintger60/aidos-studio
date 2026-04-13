import Link from 'next/link';
import type { Project } from '@/domain/models/project';
import { ProgressBar } from './progress-bar';

interface ProjectCardProps {
  project: Project;
}

const HEALTH_STYLES: Record<Project['health'], { dot: string; label: string }> = {
  healthy:  { dot: 'bg-emerald-500', label: 'Healthy' },
  warning:  { dot: 'bg-amber-500',   label: 'Warning' },
  critical: { dot: 'bg-rose-500',    label: 'Critical' },
  unknown:  { dot: 'bg-slate-500',   label: 'Not audited' },
};

function relativeTime(iso: string | null): string {
  if (!iso) return 'never';
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return 'never';
  const diffMs = Date.now() - then;
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const health = HEALTH_STYLES[project.health];
  const migration = project.migration;
  const progressPct =
    migration && migration.totalTasks > 0
      ? Math.round((migration.completedTasks / migration.totalTasks) * 100)
      : 0;

  return (
    <Link
      href={`/project/${project.id}`}
      className="group block rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      aria-label={`Open ${project.name} details`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-xl font-semibold tracking-tight">
              {project.name}
            </h3>
            {project.uncommittedChanges && (
              <span
                className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-500"
                aria-label="Uncommitted changes"
                title="Uncommitted changes"
              >
                ●
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {project.framework}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${health.dot}`}
              aria-hidden="true"
            />
            <span className="text-xs font-medium">{health.label}</span>
          </div>
          <span className="tabular-nums text-xs text-muted-foreground">
            {project.violations} violation{project.violations === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 text-xs">
        <span className="rounded-md bg-muted/60 px-2 py-1 font-mono text-muted-foreground">
          {project.adapter}
        </span>
        <span className="rounded-md bg-muted/60 px-2 py-1 font-mono text-muted-foreground">
          {project.preset}
        </span>
        {project.adoptedFromExisting && (
          <span className="rounded-md bg-primary/15 px-2 py-1 font-mono text-primary">
            adopted
          </span>
        )}
      </div>

      {migration && (
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span>Migration</span>
            <span className="tabular-nums">
              {migration.completedTasks}/{migration.totalTasks} tasks
            </span>
          </div>
          <ProgressBar value={progressPct} />

          {migration.nextStoryId && (
            <p className="mt-2 truncate text-xs text-muted-foreground">
              Next: <span className="font-mono">{migration.nextStoryId}</span>
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-mono tabular-nums">
          {relativeTime(project.lastCommitAt)}
        </span>
        <span className="opacity-0 transition-opacity group-hover:opacity-100">
          Open →
        </span>
      </div>
    </Link>
  );
}
