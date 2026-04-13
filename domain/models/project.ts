import { z } from 'zod';

// Project domain model — runtime-validated via Zod.
// See .devos/runtime-validation.md — Zod at every boundary.

export const ProjectHealthSchema = z.enum(['healthy', 'warning', 'critical', 'unknown']);
export type ProjectHealth = z.infer<typeof ProjectHealthSchema>;

export const MigrationProgressSchema = z.object({
  totalStories: z.number().int().nonnegative(),
  completedStories: z.number().int().nonnegative(),
  totalTasks: z.number().int().nonnegative(),
  completedTasks: z.number().int().nonnegative(),
  nextStoryId: z.string().optional(),
});
export type MigrationProgress = z.infer<typeof MigrationProgressSchema>;

export const ProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  path: z.string().min(1),

  // Stack
  adapter: z.string(),
  framework: z.string(),
  language: z.string(),
  preset: z.enum(['solo-dev', 'startup-mvp', 'enterprise']),

  // Health
  violations: z.number().int().nonnegative(),
  criticalViolations: z.number().int().nonnegative(),
  majorViolations: z.number().int().nonnegative(),
  minorViolations: z.number().int().nonnegative(),
  health: ProjectHealthSchema,

  // Migration (if any)
  migration: MigrationProgressSchema.nullable(),

  // Git metadata
  lastCommitAt: z.string().datetime().nullable(),
  lastCommitMessage: z.string().nullable(),
  uncommittedChanges: z.boolean(),

  // AIDeveloperOS metadata
  adoptedAt: z.string().datetime().nullable(),
  adoptedFromExisting: z.boolean(),
});

export type Project = z.infer<typeof ProjectSchema>;
