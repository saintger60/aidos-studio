import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * aidos.config.json schema — each project's main config file.
 * Structure varies by adapter but the fields we care about are stable.
 */
export interface LayerRules {
  [layer: string]: string[]; // layer -> allowed imports
}

export interface GateStep {
  name: string;
  cmd: string;
  devSkip?: boolean;
  e2eOnly?: boolean;
}

export interface AidosConfig {
  adapter: string | null;
  preset: string | null;
  layers: Record<string, string>;
  layerRules: LayerRules;
  fileSizeLimits: Record<string, number>;
  forbiddenPatterns: string[];
  gateSteps: GateStep[];
  governance: {
    level: string;
    gateMode: string;
    requirePlan: boolean;
    requireCompletionReport: boolean;
  } | null;
  commitProtocol: {
    conventionalCommits: boolean;
    autoCommitOnPass: boolean;
    autoPush: boolean;
    requireHooks: boolean;
  } | null;
  raw: unknown;
}

const EMPTY: AidosConfig = {
  adapter: null,
  preset: null,
  layers: {},
  layerRules: {},
  fileSizeLimits: {},
  forbiddenPatterns: [],
  gateSteps: [],
  governance: null,
  commitProtocol: null,
  raw: null,
};

export function loadAidosConfig(cwd: string = getProjectCwd()): AidosConfig {
  const path = join(cwd, 'aidos.config.json');
  if (!existsSync(path)) return { ...EMPTY };

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return { ...EMPTY };
  }
  if (!raw || typeof raw !== 'object') return { ...EMPTY };
  const c = raw as Record<string, unknown>;

  return {
    adapter: typeof c.adapter === 'string' ? c.adapter : null,
    preset: typeof c.preset === 'string' ? c.preset : null,
    layers: isRecord(c.layers) ? (c.layers as Record<string, string>) : {},
    layerRules: parseLayerRules(c.layerRules),
    fileSizeLimits: isRecord(c.fileSizeLimits)
      ? (c.fileSizeLimits as Record<string, number>)
      : {},
    forbiddenPatterns: Array.isArray(c.forbiddenPatterns)
      ? c.forbiddenPatterns.filter((p): p is string => typeof p === 'string')
      : [],
    gateSteps: Array.isArray(c.gateSteps) ? parseGateSteps(c.gateSteps) : [],
    governance: parseGovernance(c.governance),
    commitProtocol: parseCommitProtocol(c.commitProtocol),
    raw,
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseLayerRules(raw: unknown): LayerRules {
  if (!isRecord(raw)) return {};
  const out: LayerRules = {};
  for (const [layer, allowed] of Object.entries(raw)) {
    if (Array.isArray(allowed)) {
      out[layer] = allowed.filter((a): a is string => typeof a === 'string');
    }
  }
  return out;
}

function parseGateSteps(raw: unknown[]): GateStep[] {
  return raw
    .filter((s): s is Record<string, unknown> => isRecord(s))
    .map((s) => ({
      name: typeof s.name === 'string' ? s.name : 'unknown',
      cmd: typeof s.cmd === 'string' ? s.cmd : '',
      devSkip: s.devSkip === true,
      e2eOnly: s.e2eOnly === true,
    }));
}

function parseGovernance(raw: unknown): AidosConfig['governance'] {
  if (!isRecord(raw)) return null;
  return {
    level: typeof raw.level === 'string' ? raw.level : 'standard',
    gateMode: typeof raw.gateMode === 'string' ? raw.gateMode : 'dev',
    requirePlan: raw.requirePlan === true,
    requireCompletionReport: raw.requireCompletionReport === true,
  };
}

function parseCommitProtocol(raw: unknown): AidosConfig['commitProtocol'] {
  if (!isRecord(raw)) return null;
  return {
    conventionalCommits: raw.conventionalCommits !== false,
    autoCommitOnPass: raw.autoCommitOnPass !== false,
    autoPush: raw.autoPush !== false,
    requireHooks: raw.requireHooks !== false,
  };
}
