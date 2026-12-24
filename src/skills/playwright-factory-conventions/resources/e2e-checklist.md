# E2E Hybrid Test Review Checklist

Perform the **full UI checklist**, the **full API checklist**, AND these **E2E-specific checks**:

## E2E Critical Errors (Must Fix)
1. **UI used for setup when API exists** — test data preparation must use API setup.
2. **UI-only verification** — E2E tests must verify final state on **both UI and API**.
3. **Missing API setup verification** — setup API calls must assert expected status codes (e.g., `201`).
4. **Missing or incomplete API cleanup** — every resource created during setup must be deleted via API.
5. **Duplicate API layers** — creating `*E2ESteps` or `*Helper` when `<Resource>APIRequest` / `<Resource>APISteps` already exist.
6. **`try/catch` or `try/finally` in refactored test body** — move cleanup into fixtures or `afterEach` hooks during refactoring.
7. **Test interdependence** — tests relying on execution order or leftover state from another spec.

## E2E Quality Issues (Should Fix)
8. **Overly broad scope** — E2E should cover critical business journeys, not exhaustive field validation (that belongs in API/UI tests).
9. **Missing tags** — tag critical flows with `@smoke` / `@regression`.
