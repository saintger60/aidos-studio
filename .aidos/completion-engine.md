# AGENT COMPLETION ENGINE

This defines mandatory completion protocol for all development tasks.

---

## COMPLETION PROTOCOL

A task is NOT complete until ALL steps below succeed.

### Step 1 — Validation

Run project gate command. If validation fails: **STOP** — Fix violations before proceeding.

### Step 2 — Architecture Compliance Check

Verify:

- No forbidden imports
- Correct layer dependencies
- No circular dependencies
- No direct env access outside infrastructure layer

If violations exist: **STOP** — Fix architecture.

### Step 3 — Documentation Sync

Check if changes affect:

- Integrations
- ENV variables
- Public APIs
- Architecture

If yes, update relevant docs.

### Step 4 — File Size Governance

Verify file size limits per adapter config. If exceeded: extract helpers/types/modules.

### Step 5 — Completion Report

Output structured report per `report-schema.md`.

---

## FAILURE CONDITION

If ANY step fails:

```
TASK_COMPLETION_STATUS: FAILED
```

Fix issues before continuing.

---

## ENFORCEMENT

This protocol is mandatory.

- No task may finalize without `VALIDATION_STATUS: PASS`
- No task may finalize without a `TASK_COMPLETION_REPORT`
- No task may finalize without docs sync verification
- No task may finalize if dependency guard fails
- Self-healing loop MUST be followed for retry logic
