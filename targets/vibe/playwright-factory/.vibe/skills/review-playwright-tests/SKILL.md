---
name: review-playwright-tests
description: Run a strict Staff-level read-only code review on Playwright API, UI, or E2E test files.
user-invocable: true
disable-model-invocation: true
argument-hint: "[target]"
---

# Review Playwright Tests

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `target`: Test file or directory path (tests/api/..., tests/ui/..., or tests/e2e/...)

Route to the matching reviewer agent based on the target path:
- `tests/api/**` → `api-test-code-review`
- `tests/ui/**` → `ui-test-code-review`
- `tests/e2e/**` → `e2e-test-code-review`

Produce a strict read-only audit with Critical, Quality, and Minor findings and a final verdict.
