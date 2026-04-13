import { NextResponse } from 'next/server';
import { z } from 'zod';

// Intent classifier API route.
//
// Phase 1 (this file): deterministic keyword matcher. Zero LLM calls, zero
// cost. Handles the ~10 most common intents in Turkish + English.
//
// Phase 2 (TODO): fall back to Claude API if confidence < 0.6 for better
// free-form handling. See .devos/runtime-validation.md for boundary rules.

const IntentRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(500),
  projectIds: z.array(z.string()).max(100).optional(),
});

type Intent =
  | 'new_project'
  | 'adopt_existing'
  | 'open_project'
  | 'run_migrate'
  | 'run_gate'
  | 'query_metrics'
  | 'show_docs'
  | 'help'
  | 'unknown';

interface IntentResult {
  intent: Intent;
  confidence: number;
  projectId: string | null;
  target: string | null;
  reasoning: string;
}

interface ApiEnvelope<T> {
  data: T | null;
  error: { code: string; message: string } | null;
}

// ── Deterministic keyword matcher ─────────────────────────────────────────
//
// Each intent maps to a weighted set of Turkish + English trigger words.
// Input is tokenized, stopwords removed, matched against triggers.
// Winner is the intent with the highest weighted score.

const INTENT_RULES: Record<Exclude<Intent, 'unknown'>, { weight: number; triggers: string[] }> = {
  new_project: {
    weight: 10,
    triggers: [
      // English
      'new', 'create', 'start', 'initialize', 'scaffold', 'project', 'app',
      // Turkish
      'yeni', 'baslatmak', 'baslatayim', 'olustur', 'olusturmak', 'kurmak',
      'projeye', 'proje', 'baslamak', 'baslayayim',
    ],
  },
  adopt_existing: {
    weight: 10,
    triggers: [
      'adopt', 'existing', 'retrofit', 'import', 'onboard', 'integrate',
      'mevcut', 'refactor', 'refaktor', 'ekle', 'entegre', 'devosa',
      'benimsemek',
    ],
  },
  open_project: {
    weight: 8,
    triggers: [
      'open', 'show', 'view', 'goster', 'ac', 'acikla', 'detay', 'detail',
    ],
  },
  run_migrate: {
    weight: 9,
    triggers: [
      'migrate', 'migration', 'fix', 'gocur', 'coz', 'duzelt', 'violation',
      'task', 'batch', 'sonraki', 'next', 'work',
    ],
  },
  run_gate: {
    weight: 9,
    triggers: [
      'gate', 'validate', 'check', 'kontrol', 'dogrula', 'audit', 'saglik',
      'tara', 'scan',
    ],
  },
  query_metrics: {
    weight: 7,
    triggers: [
      'metric', 'metrik', 'stats', 'istatistik', 'health', 'durum',
      'rapor', 'report', 'dashboard', 'panel',
    ],
  },
  show_docs: {
    weight: 6,
    triggers: [
      'doc', 'docs', 'documentation', 'dokuman', 'dokumantasyon', 'rehber',
      'guide', 'how',
    ],
  },
  help: {
    weight: 5,
    triggers: [
      'help', 'yardim', 'help me', 'how do i', 'nasil', 'what can',
    ],
  },
};

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'to', 'for', 'of', 'and', 'or',
  've', 'ile', 'icin', 'bir', 'bu', 'su', 'ben', 'sen',
  'istiyorum', 'istedim', 'want', 'would', 'like',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function classify(prompt: string, projectIds: string[]): IntentResult {
  const tokens = tokenize(prompt);
  if (tokens.length === 0) {
    return {
      intent: 'unknown',
      confidence: 0,
      projectId: null,
      target: null,
      reasoning: 'Empty or stopword-only input',
    };
  }

  // Score each intent
  const scores: Record<string, number> = {};
  for (const [intent, rule] of Object.entries(INTENT_RULES)) {
    const triggerSet = new Set(rule.triggers);
    let hits = 0;
    for (const tok of tokens) {
      if (triggerSet.has(tok)) hits++;
      else {
        // partial match for agglutinative suffixes (Turkish)
        for (const t of rule.triggers) {
          if (t.length >= 4 && (tok.includes(t) || t.includes(tok))) {
            hits += 0.5;
            break;
          }
        }
      }
    }
    scores[intent] = hits * rule.weight;
  }

  // Winner
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topIntent, topScore] = sorted[0] ?? ['unknown', 0];

  // Project reference detection: if prompt contains any known project id
  const projectId = projectIds.find((id) => tokens.some((t) => t.includes(id))) ?? null;

  // Confidence heuristic: normalize top score by rough max (10 * 3 hits)
  const confidence = Math.min(1, topScore / 30);

  if (topScore === 0) {
    return {
      intent: 'unknown',
      confidence: 0,
      projectId,
      target: null,
      reasoning: 'No trigger words matched any intent',
    };
  }

  return {
    intent: topIntent as Intent,
    confidence,
    projectId,
    target: null,
    reasoning: `Top score: ${topIntent} @ ${topScore.toFixed(1)}`,
  };
}

// ── Response helpers ──────────────────────────────────────────────────────
function ok<T>(data: T): NextResponse<ApiEnvelope<T>> {
  return NextResponse.json<ApiEnvelope<T>>({ data, error: null }, { status: 200 });
}

function fail(status: number, code: string, message: string): NextResponse<ApiEnvelope<never>> {
  return NextResponse.json<ApiEnvelope<never>>(
    { data: null, error: { code, message } },
    { status }
  );
}

// ── Route handler ─────────────────────────────────────────────────────────
export async function POST(request: Request): Promise<NextResponse<ApiEnvelope<IntentResult>>> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return fail(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }

  const parsed = IntentRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail(400, 'VALIDATION_ERROR', parsed.error.issues.map((i) => i.message).join('; '));
  }

  const result = classify(parsed.data.prompt, parsed.data.projectIds ?? []);
  return ok(result);
}
