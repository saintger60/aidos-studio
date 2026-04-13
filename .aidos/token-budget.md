---
id: token-budget
title: Token Budget Protocol
triggers: [token budget, llm tokens, context window, prompt size, token limit, cost control]
domains: [ai, performance]
taskTypes: [performance-tuning, feature]
weight: 6
---

# Token Budget Protocol

## Purpose
Enforce token efficiency across all DevOS operations.

## Budget Tiers

### Tier 1 — Planning (one-time, higher budget)
- Requirements analysis: 8K input / 4K output
- Stack selection: 4K input / 2K output
- Task decomposition: 6K input / 4K output
- Total planning phase: ~30K tokens

### Tier 2 — Implementation (per-task, strict budget)
- Context assembly: 6K input
- Implementation output: 4K output
- Validation: 2K input / 1K output
- Total per task: ~13K tokens

### Tier 3 — Maintenance (minimal)
- Context map update: 500 tokens
- Gate result parsing: 500 tokens
- Commit message: 200 tokens

## Enforcement Rules

1. **Never read a full file if context-map can answer the question**
   - Wrong: `Read src/auth/login.ts` (500 tokens) to check if it exists
   - Right: `context-map.json["src/auth/login.ts"]` (10 tokens)

2. **Never read files outside the task's scope**
   - Task is in `ui` layer → don't read `infrastructure/` files
   - Exception: dependency files listed in task.dependsOn

3. **Never output unchanged code**
   - Wrong: Output full 200-line file when changing 5 lines
   - Right: Output only the changed function/section

4. **Never repeat instructions in output**
   - Wrong: "I'll now implement the login endpoint..."
   - Right: Just output the code

5. **Use git diff instead of full file reads for context**
   - `git diff HEAD~1 -- src/auth/` is cheaper than reading all auth files

## Token Tracking

After each task, log to `.devos/token-budget.json`:

```json
{
  "tasks": {
    "T2.1.1": {
      "inputTokens": 5200,
      "outputTokens": 3100,
      "filesRead": 4,
      "filesWritten": 2,
      "timestamp": "2026-04-11T10:30:00Z"
    }
  },
  "totals": {
    "inputTokens": 45000,
    "outputTokens": 28000,
    "tasksCompleted": 12
  }
}
```

## Alerts
- Single task > 15K total tokens → WARN (context too broad)
- Single task > 25K total tokens → FAIL (must narrow scope)
- Average per task > 12K → review context assembly strategy
