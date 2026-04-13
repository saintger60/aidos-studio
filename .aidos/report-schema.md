# REPORT SCHEMA — Mandatory Completion Report Format

All task completion reports MUST follow this exact schema.

No free-form text allowed. Only structured fields.

---

## Schema Definition

```
TASK_COMPLETION_REPORT
----------------------------------------------
TASK_TYPE:              FEATURE | REFACTOR | BUGFIX | INTEGRATION | ARCHITECTURE | DOCS
FILES_MODIFIED:         [list of relative paths]
FILES_CREATED:          [list of relative paths]
FILES_SPLIT:            [list of split operations: source -> extracted]
VALIDATION_STATUS:      PASS | FAIL
VALIDATION_ATTEMPTS:    [number, 1-5]
ARCHITECTURE_VIOLATIONS: NONE | [list]
DOCS_UPDATED:           [list of updated docs] | NOT_REQUIRED
INTEGRATION_DRIFT:      NONE | [list of drifted services]
ENV_DRIFT:              NONE | [list of missing env vars]
FINAL_STATUS:           SUCCESS | FAILED
```

---

## Field Rules

| Field                     | Required | Type      | Constraint                  |
| ------------------------- | -------- | --------- | --------------------------- |
| `TASK_TYPE`               | YES      | enum      | Must be one of 6 categories |
| `FILES_MODIFIED`          | YES      | list      | Relative paths only         |
| `FILES_CREATED`           | YES      | list      | Empty list if none          |
| `FILES_SPLIT`             | YES      | list      | Empty list if none          |
| `VALIDATION_STATUS`       | YES      | enum      | PASS or FAIL                |
| `VALIDATION_ATTEMPTS`     | YES      | number    | 1-5                         |
| `ARCHITECTURE_VIOLATIONS` | YES      | enum/list | NONE or violation list      |
| `DOCS_UPDATED`            | YES      | list/enum | File list or NOT_REQUIRED   |
| `INTEGRATION_DRIFT`       | YES      | enum/list | NONE or drift list          |
| `ENV_DRIFT`               | YES      | enum/list | NONE or drift list          |
| `FINAL_STATUS`            | YES      | enum      | SUCCESS or FAILED           |

---

## Example

```
TASK_COMPLETION_REPORT
----------------------------------------------
TASK_TYPE:              FEATURE
FILES_MODIFIED:         src/auth/login.ts, src/routes/auth.ts
FILES_CREATED:          src/auth/login.helpers.ts
FILES_SPLIT:            login.ts -> login.helpers.ts
VALIDATION_STATUS:      PASS
VALIDATION_ATTEMPTS:    1
ARCHITECTURE_VIOLATIONS: NONE
DOCS_UPDATED:           NOT_REQUIRED
INTEGRATION_DRIFT:      NONE
ENV_DRIFT:              NONE
FINAL_STATUS:           SUCCESS
```

---

## Enforcement

- Reports missing any field are INVALID
- Reports with free-form text are INVALID
- Every completed task MUST produce this report
