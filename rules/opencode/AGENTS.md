## QA Automation Rules

Before creating or editing a file that matches a pattern below, read the linked rule file and follow it.
Load a rule file only when a matching file is in scope.

| Files | Rule | Scope |
| --- | --- | --- |
| `perf/**/*.js`<br>`perf/**/*.ts`<br>`**/*.k6.js`<br>`**/*.k6.ts` | [k6-performance](.opencode/rules/k6-performance.md) | Grafana k6 performance test standards — tagged requests, SLO thresholds, realistic pacing, SharedArray data, and no hardcoded secrets. |
| `tests/api/**/*.spec.ts`<br>`src/api/**/*.ts` | [playwright-api](.opencode/rules/playwright-api.md) | API testing standards for Playwright — APIRequest wrapper, OpenAPI source of truth, HTTP status constants, and Zod schema validation. |
| `src/**/*.ts`<br>`tests/**/*.ts`<br>`playwright.config.ts` | [playwright-architecture](.opencode/rules/playwright-architecture.md) | Core Playwright + TypeScript project architecture, directory layout, path aliases, naming conventions, fixtures, and strict TypeScript standards. |
| `tests/e2e/**/*.spec.ts` | [playwright-e2e](.opencode/rules/playwright-e2e.md) | Hybrid E2E testing standards for Playwright — API setup, UI business action, dual UI+API verification, and mandatory API cleanup. |
| `tests/ui/**/*.spec.ts`<br>`src/ui/**/*.ts` | [playwright-ui](.opencode/rules/playwright-ui.md) | UI testing standards for Playwright — Page Object Model discipline, locator priority, web-first assertions, and anti-flakiness rules. |
| `tests/security/**`<br>`**/*.security.spec.ts` | [security-testing](.opencode/rules/security-testing.md) | Security testing guardrails for QA — mandatory authorization gate, synthetic accounts only, no destructive payloads, and no secrets in code. |
