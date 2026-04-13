---
id: test-generator
title: Test Generator Protocol
triggers: [test generator, generate tests, test scaffolding, property testing]
domains: [testing]
taskTypes: [test]
weight: 5
---

# Test Generator Protocol

## Purpose
Automatically generate tests after each implementation task.
Every task completion triggers test generation for the changed code.

## Test Strategy by Task Type

### API Tasks
Generate:
- Unit test for handler/controller logic
- Integration test with real DB (if available)
- Request/response validation test

```
Input:  POST /api/auth/login endpoint
Output:
  - test_login_success (valid credentials)
  - test_login_invalid_password (wrong password -> 401)
  - test_login_missing_fields (no email -> 400)
  - test_login_nonexistent_user (unknown email -> 401)
```

### UI Tasks
Generate:
- Component render test
- User interaction test
- Accessibility basics (role, label)

```
Input:  LoginForm component
Output:
  - renders_login_form (form elements present)
  - submits_with_valid_data (calls onSubmit)
  - shows_validation_errors (empty fields -> error messages)
  - submit_button_disabled_while_loading
```

### Feature/Service Tasks
Generate:
- Unit test for each public function
- Edge cases (null, empty, boundary values)
- Error path test

```
Input:  calculatePrice(items, discount)
Output:
  - calculates_total_without_discount
  - applies_percentage_discount
  - handles_empty_items_array
  - throws_on_negative_discount
  - handles_zero_price_items
```

### Model/Schema Tasks
Generate:
- Validation test (valid data passes)
- Rejection test (invalid data fails)
- Type coercion test (if applicable)

## Test Framework Selection

| Adapter | Unit Framework | E2E Framework | Assertion |
|---------|---------------|---------------|-----------|
| nextjs | vitest | playwright | expect |
| flutter | flutter_test | integration_test | expect |
| python-fastapi | pytest | httpx | assert |
| react-native | jest | detox | expect |
| go | go test | httptest | t.Error |
| django | pytest-django | playwright | assert |
| express | vitest | supertest | expect |
| nestjs | jest | supertest | expect |
| spring-boot | junit5 | testcontainers | assertThat |
| dotnet | xunit | playwright | Assert |

## Coverage Targets

| Preset | Min Coverage | Required |
|--------|-------------|----------|
| solo-dev | None | No |
| startup-mvp | 60% | Recommended |
| enterprise | 80% | Enforced in gate |

## Test File Naming

| Language | Convention | Example |
|----------|-----------|---------|
| TypeScript | `*.test.ts` / `*.spec.ts` | `login.test.ts` |
| Python | `test_*.py` | `test_login.py` |
| Dart | `*_test.dart` | `login_test.dart` |
| Go | `*_test.go` | `login_test.go` |
| Java/Kotlin | `*Test.java` | `LoginTest.java` |
| C# | `*Tests.cs` | `LoginTests.cs` |

## Test Location

```
Same directory:     src/auth/login.ts    -> src/auth/login.test.ts
Test directory:     src/auth/login.ts    -> __tests__/auth/login.test.ts
Python convention:  app/auth/login.py    -> tests/unit/test_login.py
Go convention:      internal/auth/login.go -> internal/auth/login_test.go
```

Prefer test directory approach for cleaner source tree.

## Generation Rules

1. NEVER mock the database in integration tests (use test DB)
2. NEVER test implementation details — test behavior
3. NEVER generate tests that always pass (no assertions)
4. Each test must have exactly ONE assertion focus
5. Use descriptive test names that explain the scenario
6. Generate both happy path AND error path tests
7. Minimum 3 tests per implementation task
