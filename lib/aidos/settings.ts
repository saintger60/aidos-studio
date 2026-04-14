import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import {
  AutomationSettingsSchema,
  DEFAULT_SETTINGS,
  type AutomationSettings,
} from './settings-schema';
import { getProjectCwd } from './cwd';

/**
 * Server-side settings IO. For the pure schema (safe to import from
 * client components), see settings-schema.ts.
 */

// Re-export so existing imports from '@/lib/aidos/settings' keep working.
export { AutomationSettingsSchema, DEFAULT_SETTINGS };
export type { AutomationSettings };

function settingsPath(cwd: string): string {
  return join(cwd, '.aidos', 'settings.json');
}

export function loadSettings(cwd: string = getProjectCwd()): AutomationSettings {
  const path = settingsPath(cwd);
  if (!existsSync(path)) return DEFAULT_SETTINGS;
  try {
    const raw = JSON.parse(readFileSync(path, 'utf-8'));
    const parsed = AutomationSettingsSchema.safeParse(raw);
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(
  settings: AutomationSettings,
  cwd: string = getProjectCwd()
): void {
  const path = settingsPath(cwd);
  const dir = dirname(path);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(path, JSON.stringify(settings, null, 2) + '\n');
}
