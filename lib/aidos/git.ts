import { execSync } from 'child_process';
import { getProjectCwd } from './cwd';

export interface GitStatus {
  branch: string;
  uncommitted: number;
  ahead: number;
  behind: number;
  lastCommit: { hash: string; message: string; date: string } | null;
}

export function loadGitStatus(cwd: string = getProjectCwd()): GitStatus | null {
  try {
    const branch = run('git rev-parse --abbrev-ref HEAD', cwd).trim();
    const statusOut = run('git status --porcelain', cwd);
    const uncommitted = statusOut.split('\n').filter((l) => l.trim().length > 0).length;

    let lastCommit: GitStatus['lastCommit'] = null;
    try {
      const log = run('git log -1 --format=%H%x00%s%x00%ci', cwd).trim();
      const [hash, message, date] = log.split('\x00');
      if (hash) lastCommit = { hash: hash.slice(0, 7), message, date };
    } catch {
      // no commits yet
    }

    let ahead = 0;
    let behind = 0;
    try {
      const upstream = run('git rev-list --left-right --count @{u}...HEAD', cwd).trim();
      const parts = upstream.split(/\s+/).map((n) => parseInt(n, 10));
      behind = Number.isFinite(parts[0]) ? parts[0] : 0;
      ahead = Number.isFinite(parts[1]) ? parts[1] : 0;
    } catch {
      // no upstream tracked
    }

    return { branch, uncommitted, ahead, behind, lastCommit };
  } catch {
    return null;
  }
}

function run(cmd: string, cwd: string): string {
  return execSync(cmd, {
    cwd,
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'ignore'],
  });
}
