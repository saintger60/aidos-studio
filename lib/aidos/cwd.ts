/**
 * Project root resolver — single source of truth for "which project does
 * the panel show data for?"
 *
 * The panel itself ships as devos-studio (or, eventually, a standalone
 * `aidos-studio` package). When a user runs the panel inside a different
 * project via the `aidos-studio` CLI, we want the loaders to read from
 * THAT project's filesystem, not the panel's own directory.
 *
 *   AIDOS_PROJECT_CWD=/path/to/their-project npx aidos-studio
 *
 * If the env var isn't set, we fall back to process.cwd() — which is the
 * panel directory when running standalone (devos-studio) and is therefore
 * the right "self-hosted" default.
 *
 * Loaders should always use this helper, never raw process.cwd().
 */
export function getProjectCwd(): string {
  const env = process.env.AIDOS_PROJECT_CWD;
  if (env && env.length > 0) return env;
  return process.cwd();
}
