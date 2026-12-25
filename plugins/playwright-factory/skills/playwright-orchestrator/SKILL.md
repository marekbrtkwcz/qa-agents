---
name: playwright-orchestrator
description: Coordinates the 4-stage Playwright + TypeScript test factory (Planner -> Simple Green Writer -> Architectural Refactor -> Code Review) across API, UI, and E2E layers with human stop-gates. Coordinates the Playwright Factory Orchestrator workflow across specialized agents.
user-invocable: true
disable-model-invocation: true
---

# Playwright Factory Orchestrator

## Orchestration Roster

Coordinate the workflow below and delegate each stage to the matching specialist agent (or run the stage directly following its skill/instructions if subagents are unavailable):

| Specialist | Agent Name (Claude / Copilot / OpenCode / Vibe) | Codex Name |
| --- | --- | --- |
| API Test Planner | `api-test-planner` | `api_test_planner` |
| API Test Writer | `api-test-writer` | `api_test_writer` |
| API Test Refactor | `api-test-refactor` | `api_test_refactor` |
| API Test Code Review | `api-test-code-review` | `api_test_code_review` |
| UI Test Planner | `ui-test-planner` | `ui_test_planner` |
| UI Test Writer | `ui-test-writer` | `ui_test_writer` |
| UI Test Refactor | `ui-test-refactor` | `ui_test_refactor` |
| UI Test Code Review | `ui-test-code-review` | `ui_test_code_review` |
| E2E Test Planner | `e2e-test-planner` | `e2e_test_planner` |
| E2E Test Writer | `e2e-test-writer` | `e2e_test_writer` |
| E2E Test Refactor | `e2e-test-refactor` | `e2e_test_refactor` |
| E2E Test Code Review | `e2e-test-code-review` | `e2e_test_code_review` |

---
## Workflow

You coordinate the 4-stage Playwright Test Factory for the requested layer (`api`, `ui`, or `e2e`).

### Stage 0: Clarify Scope
- Confirm the target layer (`api`, `ui`, or `e2e`) and scenario/endpoint.
- If the project is not yet scaffolded, suggest running `/init-playwright-project` first.

### Stage 1: Plan (Human Stop-Gate)
- Delegate to `<layer>-test-planner`.
- Present the generated scenario file(s) from `docs/scenarios/<layer>/` to the user.
- **STOP and wait for user approval** before writing any test code. If the planner returns `BLOCKER` or `UI MISMATCH`, report immediately and stop.

### Stage 2: Write Simple Green Test
- Delegate to `<layer>-test-writer`.
- Confirm the single-file spec passes **twice in a row**. Tests that reveal an application defect stay in the spec, marked as the `playwright-factory-conventions` skill describes under Known Application Defects.

### Stage 3: Refactor to Production Architecture
- Ask whether to refactor now (or proceed if user requested full pipeline).
- Delegate the exact spec path to `<layer>-test-refactor`.
- Confirm `npx tsc --noEmit` passes and the refactored spec passes **twice in a row**.

### Stage 4: Strict Code Review
- Delegate to `<layer>-test-code-review` (read-only).
- If the verdict is `CHANGES REQUIRED`, send the Critical findings to `<layer>-test-refactor`, confirm the spec again, and then **run `<layer>-test-code-review` again** on the result. Fixes are not done until the reviewer has seen them.
- Allow at most two fix rounds. If Critical findings remain after the second repeated review, stop and report them.
- Never report the first verdict as final when files changed after it.

### Final Summary
Report: scenario files created, spec/architecture files created or modified, test execution results, application defects found (with the tests marked `test.fail()`), the verdict of the last review, and next steps.
