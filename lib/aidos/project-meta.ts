import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

export interface ProjectMeta {
  name: string;
  description: string;
  version: string;
  adapter: string | null;
  framework: string;
  language: string;
  preset: string | null;
  scripts: Record<string, string>;
  readmeExcerpt: string | null;
  readmeTitle: string | null;
  readmeSections: Array<{ heading: string; body: string }>;
}

export function loadProjectMeta(cwd: string = getProjectCwd()): ProjectMeta {
  const pkg = readJson(join(cwd, 'package.json'));
  const aidosConfig = readJson(join(cwd, 'aidos.config.json'));
  const readme = readMaybe(join(cwd, 'README.md'));

  const deps: Record<string, string> = {
    ...(pkg?.dependencies ?? {}),
    ...(pkg?.devDependencies ?? {}),
  };

  return {
    name: pkg?.name ?? 'unknown',
    description: pkg?.description ?? '',
    version: pkg?.version ?? '0.0.0',
    adapter: aidosConfig?.adapter ?? null,
    framework: detectFramework(deps),
    language: 'typescript' in deps ? 'TypeScript' : 'JavaScript',
    preset: aidosConfig?.preset ?? null,
    scripts: pkg?.scripts ?? {},
    readmeExcerpt: extractFirstParagraph(readme),
    readmeTitle: extractTitle(readme),
    readmeSections: extractSections(readme).slice(0, 4),
  };
}

function extractTitle(text: string | null): string | null {
  if (!text) return null;
  for (const line of text.split('\n')) {
    const m = line.match(/^#\s+(.+?)\s*$/);
    if (m) return m[1].replace(/\s*[\u{1F000}-\u{1FFFF}]\s*/gu, '').trim();
  }
  return null;
}

function extractSections(text: string | null): Array<{ heading: string; body: string }> {
  if (!text) return [];
  const lines = text.split('\n');
  const sections: Array<{ heading: string; body: string }> = [];
  let current: { heading: string; body: string[] } | null = null;
  let inCode = false;
  for (const line of lines) {
    if (line.startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      if (current) sections.push({ heading: current.heading, body: current.body.join(' ').trim() });
      current = { heading: h[1].replace(/\s*[\u{1F000}-\u{1FFFF}]\s*/gu, '').trim(), body: [] };
      continue;
    }
    if (!current) continue;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('<') || trimmed.startsWith('![')) continue;
    current.body.push(trimmed.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'));
    if (current.body.join(' ').length > 240) {
      sections.push({ heading: current.heading, body: current.body.join(' ').trim().slice(0, 240) + '...' });
      current = null;
    }
  }
  if (current) sections.push({ heading: current.heading, body: current.body.join(' ').trim() });
  return sections.filter((s) => s.body.length > 0);
}

function detectFramework(deps: Record<string, string>): string {
  const clean = (v: string) => v.replace(/^[\^~]/, '');
  if (deps.next) return `Next.js ${clean(deps.next)}`;
  if (deps['react-native']) return `React Native ${clean(deps['react-native'])}`;
  if (deps.expo) return `Expo ${clean(deps.expo)}`;
  if (deps.electron) return `Electron ${clean(deps.electron)}`;
  if (deps.vite) return `Vite ${clean(deps.vite)}`;
  if (deps['@sveltejs/kit']) return `SvelteKit ${clean(deps['@sveltejs/kit'])}`;
  if (deps.nuxt) return `Nuxt ${clean(deps.nuxt)}`;
  if (deps.remix) return `Remix ${clean(deps.remix)}`;
  if (deps.express) return `Express ${clean(deps.express)}`;
  if (deps.fastify) return `Fastify ${clean(deps.fastify)}`;
  return 'Node';
}

function readJson(path: string): Record<string, any> | null {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return null;
  }
}

function readMaybe(path: string): string | null {
  if (!existsSync(path)) return null;
  try {
    return readFileSync(path, 'utf-8');
  } catch {
    return null;
  }
}

function extractFirstParagraph(text: string | null): string | null {
  if (!text) return null;
  const lines = text.split('\n');
  const para: string[] = [];
  let inPara = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('#') ||
      trimmed.startsWith('```') ||
      trimmed.startsWith('<!--') ||
      trimmed.startsWith('![') ||
      trimmed.startsWith('<img')
    ) {
      if (inPara) break;
      continue;
    }
    if (!trimmed) {
      if (inPara) break;
      continue;
    }
    inPara = true;
    para.push(trimmed);
    if (para.join(' ').length > 320) break;
  }
  if (!para.length) return null;
  const result = para.join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  return result.length > 320 ? result.slice(0, 317) + '...' : result;
}
