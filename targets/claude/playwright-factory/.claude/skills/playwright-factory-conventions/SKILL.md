---
name: playwright-factory-conventions
description: "Shared architectural standards, 4-stage factory workflow rules (Planner -> Simple Green Writer -> Architectural Refactor -> Code Review), and strict review checklists for Playwright + TypeScript API, UI, and E2E test suites."
---

# Playwright Factory Conventions

This skill defines the shared conventions used by all 12 Playwright Factory agents across `API`, `UI`, and `E2E` layers.

## The 4-Stage Pipeline

1. **Planner (`*-test-planner`)** — Read-only planning. Never writes code. Validates API capabilities against `OPENAPI_SPEC` (`.env`) and live UI behavior via Playwright MCP. Saves automation-ready scenarios to `docs/scenarios/{api,ui,e2e}/`. Stops immediately on blockers.
2. **Writer (`*-test-writer`)** — Simplicity beats architecture. Implements the scenario in a **single spec file** (`tests/{api,ui,e2e}/*.spec.ts`) without creating abstractions. Must pass **twice in a row** before completion (max 3 fix attempts per failure).
3. **Refactor (`*-test-refactor`)** — Refactors one explicitly specified working spec into production architecture (Page Objects, Components, Fixtures, APIRequest/APISteps, Factories, Zod models) without changing business behavior or weakening assertions. Must pass twice after refactoring.
4. **Code Review (`*-test-code-review`)** — Strict, read-only Staff-level audit. Never rubber-stamps. Evaluates every item in the layer checklist and reports Critical, Quality, and Minor findings with file/line references.

## Mandatory Work Summary

Every factory agent ends its response with a structured **Work Summary**:
- 📁 Files Created / Modified (table)
- ✅ Verification Result (commands run, green count, or ❌ blockers)
- 💡 Key Decisions & Trade-offs

## Reference Checklists

Load only the checklist matching the layer in scope:
- API checklist: `./resources/api-checklist.md`
- UI checklist: `./resources/ui-checklist.md`
- E2E checklist: `./resources/e2e-checklist.md`
