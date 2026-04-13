import type { Project } from '@/domain/models/project';

// Temporary mock data source. Will be replaced with a local filesystem
// scanner + AIDeveloperOS daemon query in a follow-up task. Contract matches
// the real implementation so swapping is a 1-file change.
//
// TODO(dashboard): replace with:
//   - filesystem scan of ~/Documents/**/aidos.config.json
//   - parse each aidos.config.json for stack info
//   - shell out to `aidos-migrate --json` for violation counts
//   - read plan.json for migration progress

const MOCK_PROJECTS: Project[] = [
  {
    id: 'arabulucu',
    name: 'arabulucu',
    path: '/Users/saintger/Documents/arabulucu',
    adapter: 'electron',
    framework: 'Electron + Vite + React',
    language: 'TypeScript',
    preset: 'startup-mvp',
    violations: 78,
    criticalViolations: 2,
    majorViolations: 3,
    minorViolations: 73,
    health: 'warning',
    migration: {
      totalStories: 9,
      completedStories: 1,
      totalTasks: 80,
      completedTasks: 2,
      nextStoryId: 'MIG.8',
    },
    lastCommitAt: '2026-04-13T17:00:00.000Z',
    lastCommitMessage: 'fix(dst): MIG.9 — replace naive day arithmetic with DST-safe calc',
    uncommittedChanges: false,
    adoptedAt: '2026-04-13T16:30:00.000Z',
    adoptedFromExisting: true,
  },
  {
    id: 'devos-studio',
    name: 'AIDOS Studio',
    path: '/Users/saintger/Documents/devos-studio',
    adapter: 'nextjs',
    framework: 'Next.js 14 + React',
    language: 'TypeScript',
    preset: 'startup-mvp',
    violations: 0,
    criticalViolations: 0,
    majorViolations: 0,
    minorViolations: 0,
    health: 'healthy',
    migration: null,
    lastCommitAt: null,
    lastCommitMessage: null,
    uncommittedChanges: true,
    adoptedAt: null,
    adoptedFromExisting: false,
  },
];

/**
 * Return all projects managed by AIDeveloperOS on this machine.
 * In mock mode returns canned data; in production scans the filesystem.
 */
export async function listProjects(): Promise<Project[]> {
  return Promise.resolve([...MOCK_PROJECTS]);
}

/**
 * Return a single project by id, or null if not found.
 */
export async function findProject(id: string): Promise<Project | null> {
  const all = await listProjects();
  return all.find((p) => p.id === id) ?? null;
}

/**
 * Classify a project into one of the 4 health bands.
 * Rule of thumb:
 *   - critical  → any critical violation
 *   - warning   → major or many minor (≥20)
 *   - healthy   → 0 violations
 *   - unknown   → gate hasn't run yet
 */
export function classifyHealth(project: Project): Project['health'] {
  if (project.criticalViolations > 0) return 'critical';
  if (project.majorViolations > 0 || project.minorViolations >= 20) return 'warning';
  if (project.violations === 0) return 'healthy';
  return 'unknown';
}
