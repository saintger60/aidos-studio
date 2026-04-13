# EXECUTION LOOP — Deterministic Self-Healing Flow

This defines the mandatory execution loop for all AI-driven development tasks.

---

## EXECUTION FLOW

### Step 1 — Task Classification

Classify task into ONE of:

- `FEATURE`
- `REFACTOR`
- `BUGFIX`
- `INTEGRATION`
- `ARCHITECTURE`
- `DOCS`

### Step 2 — Planning Phase (MANDATORY)

> [!CAUTION]
> Direct implementation without planning is a governance violation.

Produce plan including:

- Files to modify
- Files to create
- Risks
- Validation strategy

### Step 3 — Implementation Phase

Execute plan following:

- Project standards
- Architecture rules
- File size limits

### Step 4 — Validation

Run:

```bash
devos gate
```

### Step 5 — Self-Healing Loop (if validation fails)

```
RETRY_LOOP:
  1. Parse structured validation output
  2. Identify violation type
  3. Apply automatic fix for each violation
  4. Re-run validation
  5. If PASS -> exit loop
  6. If FAIL -> increment retry counter
  7. Max retries: 5
```

| Violation Type          | Auto-Fix Strategy                 |
| ----------------------- | --------------------------------- |
| `FILE_SIZE`             | Extract helpers/types/modules     |
| `FORBIDDEN_PATTERN`     | Remove console.log, replace `any` |
| `ENV_DRIFT`             | Add missing var to .env.example   |
| `INTEGRATION_DRIFT`     | Update integration docs           |
| `ARCHITECTURE`          | Fix forbidden imports             |
| `LAYER_VIOLATION`       | Move import to correct layer      |
| `CIRCULAR_DEPENDENCY`   | Break dependency cycle            |

### Step 6 — Failure Escalation

If validation still fails after 5 retries:

```
TASK_COMPLETION_STATUS: FAILED
REASON: Max retry limit exceeded
REMAINING_VIOLATIONS: [list]
```

### Step 7 — Completion

If validation passes -> generate `TASK_COMPLETION_REPORT` per `report-schema.md`.

---

## INVARIANTS

- Every task MUST enter the loop
- Every task MUST attempt validation
- No task may skip the retry mechanism
- Missing completion report = governance violation
