import { NextRequest, NextResponse } from 'next/server';
import { existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import { AutomationSettingsSchema, saveSettings } from '@/lib/aidos/settings';
import { getProjectCwd } from '@/lib/aidos/cwd';

const SETTINGS_PATH = join(getProjectCwd(), '.aidos', 'settings.json');

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = AutomationSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid settings', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    saveSettings(parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/aidos/settings
 *
 * Removes .aidos/settings.json so the loader falls back to DEFAULT_SETTINGS.
 * Idempotent — returns 200 even if the file didn't exist.
 */
export async function DELETE() {
  try {
    if (existsSync(SETTINGS_PATH)) {
      unlinkSync(SETTINGS_PATH);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to reset' },
      { status: 500 }
    );
  }
}
