import type { Severity } from './violations';

/**
 * Static catalog of every governance check type emitted by
 * ~/devos/core/governance/validate.ts.
 *
 * Used by the Settings tab's CheckCatalog panel to render per-check toggles.
 * When a user mutes a check, its `type` is added to `.aidos/settings.json`
 * → `gate.disabledChecks`, and validate.ts filters violations of that type
 * out of its output at the end of the run.
 *
 * Keep this list in sync with validate.ts. Each entry has:
 *   type:     exact violation.type string (UPPER_SNAKE)
 *   severity: maps via severityOf()
 *   category: human-readable grouping
 *   title:    short label for the UI
 *   desc:     one-sentence description of what the check enforces
 */

export interface CheckMeta {
  type: string;
  severity: Severity;
  category:
    | 'security'
    | 'architecture'
    | 'accessibility'
    | 'performance'
    | 'quality'
    | 'types'
    | 'dependencies'
    | 'testing'
    | 'observability';
  title: string;
  desc: string;
}

export const CHECK_CATALOG: CheckMeta[] = [
  // ── Security (critical) ──
  { type: 'SECRET_COMMITTED', severity: 'critical', category: 'security', title: 'Secret Committed', desc: 'Blocks API keys, tokens, private keys from being committed to git.' },
  { type: 'SECRET_IN_EXAMPLE', severity: 'critical', category: 'security', title: 'Secret in Example', desc: 'Catches real secrets accidentally left in .env.example files.' },
  { type: 'RAW_ENV_ACCESS', severity: 'critical', category: 'security', title: 'Raw Env Access', desc: 'Forces env access through a typed layer instead of process.env in app code.' },
  { type: 'PII_LOG', severity: 'critical', category: 'security', title: 'PII in Logs', desc: 'Blocks logging of emails, tokens, SSNs, payment details, raw request bodies.' },
  { type: 'PII_IN_LOGS', severity: 'critical', category: 'security', title: 'PII in Logs (legacy)', desc: 'Legacy alias for PII_LOG — same behavior.' },
  { type: 'URL_CONCAT', severity: 'critical', category: 'security', title: 'URL String Concat', desc: 'Blocks ad-hoc URL concatenation that breaks on query params or escapes.' },
  { type: 'URL_STRING_CONCAT', severity: 'critical', category: 'security', title: 'URL Concat (legacy)', desc: 'Legacy alias for URL_CONCAT.' },
  { type: 'TEMPLATE_URL_CONCAT', severity: 'critical', category: 'security', title: 'Template URL Concat', desc: 'Catches template literal URL concatenation with user input.' },
  { type: 'ACCESS_TOKEN_IN_RESPONSE', severity: 'critical', category: 'security', title: 'Access Token in Response', desc: 'Blocks API handlers from leaking raw access tokens in response bodies.' },
  { type: 'FETCH_WITHOUT_PARSE', severity: 'critical', category: 'security', title: 'Fetch Without Parse', desc: 'Requires every fetch() to be followed by zod/valibot parsing at the boundary.' },
  { type: 'EMPTY_CATCH', severity: 'critical', category: 'security', title: 'Empty Catch', desc: 'Empty catch blocks silently swallow bugs; must log or rethrow.' },
  { type: 'ENV_MISSING', severity: 'critical', category: 'security', title: 'Env Missing', desc: 'A required env var is referenced but missing from .env.example.' },
  { type: 'ENV_DRIFT', severity: 'critical', category: 'security', title: 'Env Drift', desc: 'Detects .env.example keys that differ from the code\'s accessed keys.' },
  { type: 'DOCKERFILE_ROOT_USER', severity: 'critical', category: 'security', title: 'Dockerfile Root', desc: 'Blocks Dockerfiles that run the container as root user.' },
  { type: 'UNSAFE_REGEX', severity: 'critical', category: 'security', title: 'Unsafe Regex', desc: 'Catches regexes with catastrophic backtracking (ReDoS).' },

  // ── Architecture (major) ──
  { type: 'ARCHITECTURE', severity: 'major', category: 'architecture', title: 'Architecture', desc: 'Top-level architectural rule violations (layer existence, project shape).' },
  { type: 'LAYER_VIOLATION', severity: 'major', category: 'architecture', title: 'Layer Violation', desc: 'Imports from forbidden layers (e.g. UI importing infrastructure directly).' },
  { type: 'FORBIDDEN_PATTERN', severity: 'major', category: 'architecture', title: 'Forbidden Pattern', desc: 'Matches user-configured forbidden regex patterns in aidos.config.json.' },
  { type: 'DUPLICATE_HTTP_CLIENT', severity: 'minor', category: 'architecture', title: 'Duplicate HTTP Client', desc: 'More than one fetch wrapper / axios instance — consolidate.' },
  { type: 'DOC_GUARD', severity: 'minor', category: 'architecture', title: 'Doc Guard', desc: 'Enforces project docs exist for features specified in doc-guard rules.' },

  // ── Correctness (critical) ──
  { type: 'MONEY_FLOAT', severity: 'critical', category: 'quality', title: 'Money Float Math', desc: 'Blocks float arithmetic on monetary values — use integer cents or a decimal lib.' },
  { type: 'MONEY_FLOAT_MATH', severity: 'critical', category: 'quality', title: 'Money Float Math (legacy)', desc: 'Legacy alias for MONEY_FLOAT.' },
  { type: 'BAD_DATE_PARSE', severity: 'critical', category: 'quality', title: 'Bad Date Parse', desc: 'Catches new Date(string) on strings that won\'t parse consistently across engines.' },
  { type: 'DATE_STRING_PARSING', severity: 'critical', category: 'quality', title: 'Date String Parsing (legacy)', desc: 'Legacy alias for BAD_DATE_PARSE.' },
  { type: 'DATE_ADD_NAIVE', severity: 'critical', category: 'quality', title: 'Naive Date Arithmetic', desc: 'Blocks adding raw milliseconds to a Date — breaks across DST transitions.' },
  { type: 'NAIVE_DATE_ARITHMETIC', severity: 'critical', category: 'quality', title: 'Naive Date Math (legacy)', desc: 'Legacy alias for DATE_ADD_NAIVE.' },

  // ── Accessibility (major) ──
  { type: 'ACCESSIBILITY', severity: 'major', category: 'accessibility', title: 'Accessibility', desc: 'General WCAG violations (contrast, focus rings, semantics).' },
  { type: 'ICON_BUTTON_NO_LABEL', severity: 'major', category: 'accessibility', title: 'Icon Button No Label', desc: 'Icon-only buttons must have an aria-label or sr-only text.' },
  { type: 'ICON_BUTTON_ARIA_LABEL', severity: 'major', category: 'accessibility', title: 'Icon Button Aria Label (legacy)', desc: 'Legacy alias for ICON_BUTTON_NO_LABEL.' },
  { type: 'PREFERS_REDUCED_MOTION', severity: 'major', category: 'accessibility', title: 'prefers-reduced-motion', desc: 'CSS animations must respect prefers-reduced-motion media query.' },
  { type: 'MISSING_LOADING', severity: 'major', category: 'accessibility', title: 'Missing Loading State', desc: 'Async routes/pages must have a loading.tsx or suspense boundary.' },

  // ── Security config (major) ──
  { type: 'MISSING_SECURITY_HEADERS', severity: 'major', category: 'security', title: 'Missing Security Headers', desc: 'Checks next.config.js / middleware for CSP, HSTS, X-Frame-Options.' },
  { type: 'SECURITY', severity: 'major', category: 'security', title: 'Security (generic)', desc: 'Generic security bucket for checks not yet split out.' },
  { type: 'SECURITY_SETUP', severity: 'major', category: 'security', title: 'Security Setup', desc: 'Verifies secure-by-default setup (helmet, CSRF, rate limit scaffolding).' },

  // ── Quality (mixed) ──
  { type: 'MISSING_TESTS', severity: 'major', category: 'testing', title: 'Missing Tests', desc: 'Pages/routes with no accompanying test file flagged for coverage.' },
  { type: 'TEST_MISSING', severity: 'major', category: 'testing', title: 'Test Missing (legacy)', desc: 'Legacy alias for MISSING_TESTS.' },
  { type: 'API_FORMAT', severity: 'major', category: 'quality', title: 'API Response Format', desc: 'API route responses must use { data, error } envelope via ok()/fail().' },
  { type: 'API_RESPONSE_FORMAT', severity: 'major', category: 'quality', title: 'API Response Format (legacy)', desc: 'Legacy alias for API_FORMAT.' },
  { type: 'MISSING_POSTCSS_CONFIG', severity: 'major', category: 'quality', title: 'Missing PostCSS Config', desc: 'Next.js/Tailwind project without postcss.config.js silently ships unstyled UIs.' },
  { type: 'EXPLICIT_ANY', severity: 'major', category: 'types', title: 'Explicit Any', desc: 'Blocks `any` type annotations — use unknown or generics.' },
  { type: 'ERROR_HANDLING', severity: 'major', category: 'quality', title: 'Error Handling', desc: 'Enforces typed error handling in critical paths.' },

  // ── Dependencies (major) ──
  { type: 'UNPINNED_DEPS', severity: 'major', category: 'dependencies', title: 'Unpinned Deps', desc: 'package.json with `^` or `~` versions in production deps.' },
  { type: 'MISSING_SBOM_WORKFLOW', severity: 'major', category: 'dependencies', title: 'Missing SBOM Workflow', desc: 'CI must produce a software bill of materials on every release.' },
  { type: 'LICENSE_VIOLATION', severity: 'major', category: 'dependencies', title: 'License Violation', desc: 'Direct deps with banned licenses (GPL, AGPL in proprietary projects).' },
  { type: 'DEPENDENCY_LICENSE', severity: 'major', category: 'dependencies', title: 'Dependency License (legacy)', desc: 'Legacy alias for LICENSE_VIOLATION.' },

  // ── Minor / style ──
  { type: 'FILE_SIZE', severity: 'minor', category: 'quality', title: 'File Size', desc: 'File exceeds the per-layer line count limit in aidos.config.json.' },
  { type: 'TODO_COMMENT', severity: 'minor', category: 'quality', title: 'TODO Comment', desc: 'Flags TODO comments as tech-debt tracking (minor in default preset).' },
  { type: 'DEBT_MARKER', severity: 'minor', category: 'quality', title: 'Debt Marker', desc: 'FIXME / HACK / XXX / BUG comments — resolve or record in tech-debt.json.' },
  { type: 'DUPLICATE_IMPORT', severity: 'minor', category: 'quality', title: 'Duplicate Import', desc: 'Same module imported twice in one file.' },
  { type: 'HARDCODED_STRING', severity: 'minor', category: 'quality', title: 'Hardcoded String', desc: 'Literal URLs, emails, or config strings that should live in config/env.' },
  { type: 'DESIGN_CONSISTENCY', severity: 'minor', category: 'quality', title: 'Design Consistency', desc: 'Hardcoded colors/sizes outside the design token system.' },
  { type: 'INLINE_STYLE', severity: 'minor', category: 'quality', title: 'Inline Style', desc: 'Inline `style={{...}}` attributes — use CSS classes or tokens.' },
  { type: 'RAW_COLOR', severity: 'minor', category: 'quality', title: 'Raw Color', desc: 'Hex or rgb() color literals outside the token system.' },
  { type: 'TURKISH_CHARACTER', severity: 'minor', category: 'quality', title: 'Turkish Character', desc: 'Non-ASCII character in a place that should be an i18n key.' },
  { type: 'TURKISH_QUALITY', severity: 'minor', category: 'quality', title: 'Turkish Quality (legacy)', desc: 'Legacy alias for TURKISH_CHARACTER.' },
  { type: 'USE_CLIENT_MISUSE', severity: 'minor', category: 'architecture', title: 'Use-Client Misuse', desc: 'Page-level `"use client"` is forbidden in Next.js App Router.' },
  { type: 'LOADING_STATE', severity: 'minor', category: 'accessibility', title: 'Loading State (legacy)', desc: 'Legacy alias for MISSING_LOADING.' },
];

/**
 * Optional filter helpers used by the UI.
 */
export function filterCatalog(
  catalog: CheckMeta[],
  options: { query?: string; severity?: Severity | 'all'; category?: string | 'all' }
): CheckMeta[] {
  const { query = '', severity = 'all', category = 'all' } = options;
  const q = query.trim().toLowerCase();
  return catalog.filter((c) => {
    if (severity !== 'all' && c.severity !== severity) return false;
    if (category !== 'all' && c.category !== category) return false;
    if (!q) return true;
    return (
      c.type.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.desc.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });
}

export function catalogCategories(): string[] {
  const set = new Set<string>();
  for (const c of CHECK_CATALOG) set.add(c.category);
  return Array.from(set).sort();
}
