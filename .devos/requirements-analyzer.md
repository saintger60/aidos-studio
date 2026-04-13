---
id: requirements-analyzer
title: Requirements Analyzer
triggers: [requirements, requirement analysis, user story, acceptance criteria, specification, spec]
domains: [process, engineering]
taskTypes: [discovery, docs]
weight: 7
---

# Requirements Analyzer Protocol

## Purpose
Transform user's natural language project description into structured requirements.

## Input
User describes what they want to build in plain language.

## Process

### Step 1 — Extract Core Requirements
From user input, identify:
- **Domain**: What industry/area? (e-commerce, health, fintech, social, education, etc.)
- **Target Users**: Who will use this? (consumers, businesses, developers, internal team)
- **Core Features**: What must it do? (list top 5-10 features)
- **Scale**: How many users? (prototype <100, mvp <10K, growth <100K, enterprise 100K+)
- **Locale**: Primary language/region

### Step 2 — Identify Non-Functional Requirements
- **Performance**: Response time expectations
- **Security**: Data sensitivity level (public, private, regulated)
- **Availability**: Uptime requirements
- **Compliance**: GDPR, HIPAA, PCI-DSS, etc.

### Step 3 — Platform Decision
Based on target users and features:

```
Consumer-facing + mobile-first    → mobile-cross + api
Consumer-facing + web-first       → web + api
Internal tool                     → web + api
Developer tool                    → cli + api
Content/marketing                 → web (static)
Full product                      → web + mobile-cross + api
```

### Step 4 — Output Structured Spec

```json
{
  "project": {
    "name": "...",
    "description": "...",
    "domain": "...",
    "targetUsers": "...",
    "scale": "mvp",
    "locale": "tr"
  },
  "platforms": ["web", "api"],
  "features": [
    { "name": "User Auth", "priority": "critical", "mvp": true },
    { "name": "Product Listing", "priority": "high", "mvp": true }
  ],
  "nonFunctional": {
    "security": "private",
    "compliance": [],
    "performance": "standard"
  }
}
```

## Rules
- DO NOT assume features the user didn't mention
- ASK if platform choice is ambiguous
- Default scale = "mvp" unless stated otherwise
- Keep description under 500 characters
