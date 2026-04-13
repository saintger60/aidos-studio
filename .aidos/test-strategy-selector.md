---
id: test-strategy-selector
title: Test Strategy Selector
triggers: [test strategy, testing plan, what to test, test selection]
domains: [testing]
taskTypes: [test, discovery]
weight: 6
---

# Test Strategy Selector Protocol

## Purpose
Select the right testing tools and approach based on adapter and project config.

## Decision Flow

```
1. Read devos.config.json -> adapter name
2. Load adapter's scaffold/structure.json -> testFramework, e2eFramework
3. Check preset -> coverage requirements
4. Generate test config if not exists
```

## Test Configs by Adapter

### nextjs
```json
{
  "unit": { "framework": "vitest", "config": "vitest.config.ts" },
  "e2e": { "framework": "playwright", "config": "playwright.config.ts" },
  "command": { "unit": "npx vitest run", "e2e": "npx playwright test" }
}
```

### flutter
```json
{
  "unit": { "framework": "flutter_test", "config": null },
  "widget": { "framework": "flutter_test", "config": null },
  "e2e": { "framework": "integration_test", "config": null },
  "command": { "unit": "flutter test test/unit/", "e2e": "flutter test integration_test/" }
}
```

### python-fastapi
```json
{
  "unit": { "framework": "pytest", "config": "pyproject.toml" },
  "e2e": { "framework": "httpx", "config": null },
  "command": { "unit": "pytest tests/unit/", "e2e": "pytest tests/e2e/" }
}
```

### react-native
```json
{
  "unit": { "framework": "jest", "config": "jest.config.js" },
  "e2e": { "framework": "detox", "config": ".detoxrc.js" },
  "command": { "unit": "npx jest", "e2e": "npx detox test" }
}
```

### go
```json
{
  "unit": { "framework": "testing", "config": null },
  "e2e": { "framework": "httptest", "config": null },
  "command": { "unit": "go test ./...", "e2e": "go test -tags=e2e ./tests/..." }
}
```

### django
```json
{
  "unit": { "framework": "pytest-django", "config": "pyproject.toml" },
  "e2e": { "framework": "playwright", "config": "playwright.config.ts" },
  "command": { "unit": "pytest", "e2e": "pytest tests/e2e/" }
}
```

### express / nestjs
```json
{
  "unit": { "framework": "vitest", "config": "vitest.config.ts" },
  "e2e": { "framework": "supertest", "config": null },
  "command": { "unit": "npx vitest run", "e2e": "npx vitest run tests/e2e/" }
}
```

### spring-boot
```json
{
  "unit": { "framework": "junit5", "config": "build.gradle" },
  "e2e": { "framework": "testcontainers", "config": null },
  "command": { "unit": "gradle test", "e2e": "gradle integrationTest" }
}
```

### dotnet
```json
{
  "unit": { "framework": "xunit", "config": "*.csproj" },
  "e2e": { "framework": "playwright", "config": null },
  "command": { "unit": "dotnet test", "e2e": "dotnet test --filter Category=E2E" }
}
```
