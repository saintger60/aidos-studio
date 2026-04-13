---
id: context-assembler
title: Context Assembler Protocol
triggers: [context, prompt context, context assembly, rag, context window, llm context, retrieval]
domains: [ai, platform]
taskTypes: [feature, infra-setup]
weight: 6
---

# Context Assembler Protocol

## Purpose
Assemble minimum-token context for a specific task. Instead of reading the full project,
read only what the task needs.

## Token Budget

| Component | Max Tokens | Priority |
|-----------|-----------|----------|
| Task definition | 200 | Required |
| Relevant governance rules | 300 | Required |
| context-map.json (full) | 500 | Required |
| Target files (read) | 3000 | Required |
| Related files (read) | 1500 | If needed |
| Recent git diff | 500 | If relevant |
| **Total budget** | **6000** | — |

## Assembly Steps

### Step 1 — Load Task
Read task definition from plan.json. Extract:
- Task type (setup, feature, api, ui, test)
- Platform (web, mobile, api)
- Dependencies (which tasks must be done first)
- Estimated files count

### Step 2 — Load Context Map
Read `.devos/context-map.json`. This is cheap (~500 tokens for 100 files).
From the map, identify:
- Files in the same module/layer as the task
- Files that the task depends on
- Files that import/export related symbols

### Step 3 — Select Files to Read
Based on task type:

```
setup   → config files + package.json + existing structure
feature → domain model + service + related tests
api     → route/controller + service + model + validation
ui      → component + page + hooks + styles
test    → source file being tested + existing test patterns
config  → config files + environment files
```

Read ONLY:
- Files identified as relevant from context-map (max 5 files)
- Files listed in task.dependsOn outputs
- DO NOT read unrelated layers

### Step 4 — Select Governance Rules
Load only relevant rules from devos.config.json:
- Layer rules for the target layer
- File size limit for the target layer
- Forbidden patterns (always loaded — small)

DO NOT load:
- Rules for other layers
- Full protocol documents (unless bugfix)

### Step 5 — Assemble Prompt

```
[TASK]
{task definition from plan.json}

[RULES]
{relevant governance rules only}

[CONTEXT FILES]
{file contents — only changed hunks if updating existing}

[OUTPUT]
Implement the task. Output ONLY the changed files with full content.
```

## Delta Mode
When updating existing files:
- Read only the section being modified (use line ranges)
- Show only the diff in output
- Reference unchanged code by line numbers, don't repeat it

## Context Map Freshness
After each task completion:
1. Run `context-map-generator.mjs --update`
2. This updates only changed files (git delta mode)
3. Next task gets accurate context for ~100 tokens cost
