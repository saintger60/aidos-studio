import { z } from 'zod';

/**
 * Pure schema definition + types — NO Node.js imports.
 *
 * This file MUST stay client-safe so it can be imported from
 * `'use client'` components (e.g. settings-export-import.tsx) for
 * runtime validation of user-provided JSON. The fs-based load/save
 * helpers live in settings.ts and import this module.
 */

export const AutomationSettingsSchema = z.object({
  git: z.object({
    autoCommitOnPass: z.boolean(),
    autoPush: z.boolean(),
    conventionalCommitsStrict: z.boolean(),
    requireHooks: z.boolean(),
  }),
  hooks: z.object({
    sessionStart: z.boolean(),
    userPromptSubmit: z.boolean(),
    postToolUse: z.boolean(),
  }),
  gate: z.object({
    mode: z.enum(['fast', 'dev', 'full']),
    maxRetries: z.number().int().min(1).max(10),
    severityThreshold: z.enum(['minor', 'major', 'critical']),
    // Check types the user has muted. validate.ts reads this list at the
    // end of its run and drops matching violations. Empty = no mutes.
    disabledChecks: z.array(z.string().regex(/^[A-Z][A-Z0-9_]*$/)),
  }),
  router: z.object({
    topK: z.number().int().min(1).max(20),
    silentMode: z.boolean(),
  }),
  memory: z.object({
    autoSaveDecisions: z.boolean(),
  }),
});

export type AutomationSettings = z.infer<typeof AutomationSettingsSchema>;

export const DEFAULT_SETTINGS: AutomationSettings = {
  git: {
    autoCommitOnPass: true,
    autoPush: true,
    conventionalCommitsStrict: true,
    requireHooks: true,
  },
  hooks: {
    sessionStart: true,
    userPromptSubmit: true,
    postToolUse: true,
  },
  gate: {
    mode: 'dev',
    maxRetries: 5,
    severityThreshold: 'major',
    disabledChecks: [],
  },
  router: {
    topK: 5,
    silentMode: false,
  },
  memory: {
    autoSaveDecisions: false,
  },
};
