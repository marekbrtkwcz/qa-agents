---
name: playwright-factory-conventions
description: "Shared architectural standards, 4-stage factory workflow rules (Planner -> Simple Green Writer -> Architectural Refactor -> Code Review), and strict review checklists for Playwright + TypeScript API, UI, and E2E test suites."
---

# Playwright Factory Conventions

This skill defines the shared conventions used by all 12 Playwright Factory agents across `API`, `UI`, and `E2E` layers.

## The 4-Stage Pipeline

1. **Planner (`*-test-planner`)** — Read-only planning. Never writes code. Validates API capabilities against `OPENAPI_SPEC` (`.env`) and live UI behavior via Playwright MCP. Saves automation-ready scenarios to `docs/scenarios/{api,ui,e2e}/`. Stops immediately on blockers.
2. **Writer (`*-test-writer`)** — Simplicity beats architecture. Implements the scenario in a **single spec file** (`tests/{api,ui,e2e}/*.spec.ts`) without creating abstractions. Must pass **twice in a row** before completion, with known application defects marked as described below (max 3 fix attempts per failure).
3. **Refactor (`*-test-refactor`)** — Refactors one explicitly specified working spec into production architecture (Page Objects, Components, Fixtures, APIRequest/APISteps, Factories, Zod models) without changing business behavior or weakening assertions. Must pass twice after refactoring.
4. **Code Review (`*-test-code-review`)** — Strict, read-only Staff-level audit. Never rubber-stamps. Evaluates every item in the layer checklist and reports Critical, Quality, and Minor findings with file/line references. Repeated after Critical findings are fixed.

## Known Application Defects

When a correct test fails because the application breaks its specification or requirement:

1. Keep the test and its assertion unchanged. Never adjust the expected value to the wrong behavior.
2. Call `test.fail(true, 'BUG: <what is wrong>')` in the test body, **right before the assertion that fails**. Failures in the setup above it then still count as real failures. Use the issue link instead of the description when there is one.
3. Report the defect in the Work Summary: request or steps, expected result with its source, actual result.

The run stays green, and the test turns red as soon as the defect is fixed, which is the signal to remove the marker. Use `test.fixme()` only when running the test is unsafe or very slow.

`test.fail()` also hides errors thrown during that test's cleanup, so delete the data before calling it where you can. Where you cannot, such as in a UI test, check the cleanup outside the test, for example in a worker-scoped fixture. Never use it for a flaky test, a test bug, or behavior the specification does not define.


Every factory agent ends its response with a structured **Work Summary**:
- 📁 Files Created / Modified (table)
- ✅ Verification Result (commands run, green count, or ❌ blockers)
- 💡 Key Decisions & Trade-offs

## Reference Checklists

Load only the checklist matching the layer in scope:
- API checklist: `./resources/api-checklist.md`
- UI checklist: `./resources/ui-checklist.md`
- E2E checklist: `./resources/e2e-checklist.md`
