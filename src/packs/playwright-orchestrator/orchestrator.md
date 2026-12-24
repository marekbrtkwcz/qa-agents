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
- Confirm the single-file spec passes **twice in a row**.

### Stage 3: Refactor to Production Architecture
- Ask whether to refactor now (or proceed if user requested full pipeline).
- Delegate the exact spec path to `<layer>-test-refactor`.
- Confirm `npx tsc --noEmit` passes and the refactored spec passes **twice in a row**.

### Stage 4: Strict Code Review
- Delegate to `<layer>-test-code-review` (read-only).
- If verdict is `CHANGES REQUIRED`, route Critical findings back to `<layer>-test-refactor` once and re-verify.

### Final Summary
Report: scenario files created, spec/architecture files created or modified, test execution results, review verdict, and next steps.
