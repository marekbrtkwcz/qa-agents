# Playwright Factory Orchestrator Guide

This pack coordinates the 4-stage Playwright + TypeScript test automation pipeline:

1. **Plan (`*-test-planner`)** — Validates OpenAPI and/or live UI via Playwright MCP and writes scenarios to `docs/scenarios/{api,ui,e2e}/`. Stops for human approval.
2. **Write (`*-test-writer`)** — Implements a simple, single-file passing test that runs green twice in a row.
3. **Refactor (`*-test-refactor`)** — Extracts Page Objects, Components, Fixtures, API Requests/Steps, Factories, and Zod models without changing behavior.
4. **Review (`*-test-code-review`)** — Runs a strict Staff-level read-only audit against layer checklists, repeated after its Critical findings are fixed.

## Recommended Order for a New Feature

1. Run the pipeline for **API** endpoints first (`api-test-*`).
2. Run the pipeline for **UI** pages/components (`ui-test-*`).
3. Run the pipeline for critical **E2E** hybrid journeys (`e2e-test-*`), reusing the API steps and Page Objects built in steps 1–2.
