import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';
import { getProjectCwd } from './cwd';

export interface ApiRoute {
  path: string;
  methods: string[];
  file: string;
}

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

export function detectApiRoutes(cwd: string = getProjectCwd()): ApiRoute[] {
  const apiDir = join(cwd, 'app', 'api');
  if (!existsSync(apiDir)) return [];

  const routes: ApiRoute[] = [];
  walk(apiDir, (filePath) => {
    if (!/route\.(ts|js|mjs|mts)$/.test(filePath)) return;
    const routeDir = filePath.replace(/\/route\.(ts|js|mjs|mts)$/, '');
    const relativeToApp = relative(join(cwd, 'app'), routeDir).replace(/\\/g, '/');
    const pathStr = '/' + relativeToApp;
    routes.push({
      path: pathStr,
      methods: detectMethods(filePath),
      file: relative(cwd, filePath),
    });
  });
  return routes.sort((a, b) => a.path.localeCompare(b.path));
}

function walk(dir: string, cb: (path: string) => void): void {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const ent of entries) {
    const p = join(dir, ent);
    let s;
    try {
      s = statSync(p);
    } catch {
      continue;
    }
    if (s.isDirectory()) walk(p, cb);
    else cb(p);
  }
}

function detectMethods(file: string): string[] {
  try {
    const content = readFileSync(file, 'utf-8');
    return METHODS.filter(
      (m) =>
        new RegExp(`export\\s+(async\\s+)?function\\s+${m}\\b`).test(content) ||
        new RegExp(`export\\s+const\\s+${m}\\b`).test(content)
    );
  } catch {
    return [];
  }
}
