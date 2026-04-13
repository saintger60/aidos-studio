---
id: task-decomposer
title: Task Decomposer Protocol
triggers: [task decomposition, breakdown, wbs, task breakdown, subtask, slicing]
domains: [process, engineering]
taskTypes: [discovery, feature]
weight: 7
---

# Task Decomposer Protocol

## Purpose
Break project features into epics -> stories -> tasks with dependency tracking.

## Process

### Step 1 — Epic Creation
Group features into epics by domain area:

```
E1: Project Setup        (always first — scaffolding, config, CI)
E2: Authentication       (if auth required)
E3: Core Feature 1       (highest priority feature)
E4: Core Feature 2       (next priority)
...
EN: Polish & Deploy      (always last)
```

### Step 2 — Story Breakdown
Each epic gets 2-5 stories. Each story = one deployable unit.

Story naming: `S{epic}.{story}` — e.g., S1.1, S1.2

```
E1: Project Setup
  S1.1: Initialize monorepo structure
  S1.2: Configure CI/CD pipeline
  S1.3: Setup development environment (Docker, env vars)

E2: Authentication
  S2.1: Email/password registration + login
  S2.2: OAuth providers (Google, Apple)
  S2.3: Protected routes + middleware
```

### Step 3 — Task Breakdown
Each story gets 2-8 tasks. Each task = one AI agent work unit.

Task naming: `T{epic}.{story}.{task}` — e.g., T1.1.1, T1.1.2

Task types:
- `setup`: Project config, dependencies, scaffolding
- `feature`: Business logic implementation
- `api`: API endpoint / backend logic
- `ui`: UI component / page
- `test`: Test creation
- `config`: Configuration, environment
- `docs`: Documentation

```
S2.1: Email/password registration + login
  T2.1.1 [api]     Create user model + migration
  T2.1.2 [api]     Register endpoint (POST /auth/register)
  T2.1.3 [api]     Login endpoint (POST /auth/login)
  T2.1.4 [api]     Unit tests for auth service
  T2.1.5 [ui]      Login page component
  T2.1.6 [ui]      Register page component
  T2.1.7 [test]    E2E test: full auth flow
```

### Step 4 — Dependency Resolution
Map task dependencies:

```json
{
  "id": "T2.1.5",
  "title": "Login page component",
  "type": "ui",
  "platform": "web",
  "dependsOn": ["T2.1.3", "T1.1.1"],
  "estimatedFiles": 3
}
```

Rules for dependencies:
- `setup` tasks have no dependencies (or depend on other setup)
- `api` tasks depend on relevant `setup` tasks
- `ui` tasks depend on relevant `api` tasks
- `test` tasks depend on the code they test
- Cross-platform tasks are independent (web login != mobile login)

### Step 5 — Execution Order
Generate topological sort of tasks:

```
Phase 1 (parallel): T1.1.1, T1.1.2, T1.1.3
Phase 2 (parallel): T2.1.1, T3.1.1
Phase 3 (parallel): T2.1.2, T2.1.3, T3.1.2
Phase 4 (parallel): T2.1.5, T2.1.6, T3.1.3
Phase 5 (parallel): T2.1.7, T3.1.4
```

## Output
Populated `epics` array in plan.json format.

## Rules
- E1 (Setup) is ALWAYS the first epic
- Every story must have at least one test task
- `estimatedFiles` helps token budgeting — be accurate
- Tasks should be atomic: one task = one commit
- Maximum 8 tasks per story (split if more)
- Mark `mvp: false` on nice-to-have epics
