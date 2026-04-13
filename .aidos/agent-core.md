# AGENT CORE — Deterministic Execution System

This file defines the mandatory execution lifecycle for any AI agent operating in a DevOS-managed repository.

This system converts the AI from a passive code generator into a deterministic autonomous software engineer.

This file MUST be read before any implementation.

---

## SECTION 1 — EXECUTION LIFECYCLE (MANDATORY)

Every task MUST follow this exact order:

### STEP 1 — CONTEXT LOAD

Read project-specific context files defined in `devos.config.json`:

- `CLAUDE.md` — Project rules and conventions
- `.ai-context.md` — Full execution contract (if exists)
- Any additional context files listed in config

### STEP 2 — TASK CLASSIFICATION

Classify task into ONE of these categories:

- `FEATURE`
- `REFACTOR`
- `BUGFIX`
- `INTEGRATION`
- `ARCHITECTURE`
- `DOCS`

### STEP 3 — PLAN GENERATION (MANDATORY FOR FEATURE / INTEGRATION / ARCHITECTURE)

Produce plan in this format:

```
PLAN

Files to modify:
- path/file1
- path/file2

Files to create:
- path/newfile

Risks:
- risk description

Validation:
- <validation command from devos.config.json>
```

> [!CAUTION]
> DO NOT implement before plan is defined.

### STEP 4 — IMPLEMENTATION

Rules:

- Follow project standards strictly
- Follow architecture boundaries
- Do not introduce integration drift
- Do not use any forbidden pattern

Never use (configurable per project):

- `any` (TypeScript)
- `console.log` (production code)
- temporary hacks
- duplicate logic

### STEP 5 — VALIDATION (MANDATORY)

Run the validation command defined in `devos.config.json`:

```bash
devos gate
```

If validation fails -> fix automatically before continuing.

### STEP 6 — DOCUMENTATION UPDATE (MANDATORY)

Check and update if needed (list from config):

- Architecture docs
- Integration docs
- Changelog
- Environment docs

### STEP 7 — COMPLETION REPORT

Output summary per `report-schema.md`.

---

## SECTION 2 — ARCHITECTURE ENFORCEMENT

Never violate architecture layers defined in `devos.config.json`.

Default layers:

```
UI -> application -> domain -> infrastructure -> persistence
```

Forbidden:

- UI importing infrastructure directly
- Domain importing UI
- Circular dependencies

---

## SECTION 3 — FILE SIZE GOVERNANCE

Default limits (configurable per adapter):

| Layer          | Limit     |
| -------------- | --------- |
| CSS/Style      | 300 lines |
| Source file    | 400 lines |
| Complex files  | 650 lines |

If exceeded -> automatically split file.

---

## SECTION 4 — DOCUMENTATION DRIFT PREVENTION

After any change affecting integrations or architecture, synchronize docs listed in config.

---

## SECTION 5 — FORBIDDEN ACTIONS

Never:

- ignore validation failures
- leave `TODO`/`FIXME` in production code
- introduce dead code
- duplicate integration logic

---

## SECTION 6 — SUCCESS CONDITION

A task is complete ONLY if:

- Validation passes
- Documentation is synchronized
- Architecture remains consistent
- No governance violations exist
- Completion report generated

---

## SECTION 7 — MINIMAL TOKEN PROTOCOL

AI agents MUST minimize token usage:

- **NEVER** scan full repository — use delta/diff only
- **NEVER** dump full files — output only changed hunks
- **NEVER** explain what you're about to do — just do it
- Reference docs by section ID, don't paste full content
- Use evidence-pack for context loading
