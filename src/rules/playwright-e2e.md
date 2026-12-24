---
description: Hybrid E2E testing standards for Playwright — API setup, UI business action, dual UI+API verification, and mandatory API cleanup.
applyTo:
  - "tests/e2e/**/*.spec.ts"
---

# Playwright E2E Testing Rules

- Keep E2E tests focused on critical business flows only.
- Always follow the hybrid flow: **API Setup → Verify Setup → UI Action → Verify UI → Verify API → API Cleanup**.
- Never use UI for test data setup when an API endpoint exists.
- Always verify final persisted state through both UI and API — UI verification alone is insufficient.
- Every test must be fully independent with no shared mutable state and mandatory API cleanup.
- Group related scenarios with `test.describe()` and tag appropriately (`@smoke`, `@regression`).
- Never hardcode URLs or credentials; rely on `baseURL` and `.env`.
