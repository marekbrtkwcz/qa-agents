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
