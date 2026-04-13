# BUG FIX PROTOCOL (NON-BYPASSABLE)

When a user reports a bug, these steps MUST be followed IN ORDER and WITHOUT SKIPPING.

---

## Steps

### 1. DO NOT GUESS

Never fix based on assumptions. Establish a definitive diagnosis first.

### 2. REPRODUCE

Prove the bug exists with a concrete test:
- curl / httpie for API issues
- Playwright / Cypress for UI issues
- Unit test for logic issues

Show the user: "I observed this error. Here is proof."

### 3. DIAGNOSE

Collect concrete data:
- Console logs
- Network requests
- Error stack traces
- DOM state / CSS computed values
- Database queries

Identify the ROOT CAUSE with certainty.

### 4. FIX

Fix ONLY the diagnosed issue. One fix at a time. No code changes without diagnosis.

### 5. RESTART

Restart the development server after every fix (adapter-specific command).

### 6. VERIFY

Re-run the EXACT same test from Step 2.

Show the user:
- Before: X error
- After: 0 errors
- Application works: yes

### 7. NEVER SAY "FIXED" WITHOUT PROOF

Gate PASS != fix verification. Gate only checks build/lint/test, NOT runtime behavior.

---

## Rules

- Steps 1-3 MUST complete before ANY code changes
- Step 6 MUST complete before saying "fixed"
- Provide before/after comparison to user ALWAYS
- Violation: claiming "fixed" without evidence is FORBIDDEN
