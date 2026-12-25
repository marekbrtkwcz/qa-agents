# QA Automation Rules

## Rule: playwright-architecture

**Applies to:** `src/**/*.ts`, `tests/**/*.ts`, `playwright.config.ts`

# Playwright + TypeScript Architecture Rules

Prioritize readability, maintainability, stability (low flaky rate), and clear separation of responsibilities.

## Directory Layout

- `src/api/consts/` — API endpoint paths and HTTP status code constants (`*.const.ts`)
- `src/api/models/` — TypeScript interfaces and Zod schemas (`*.model.ts`)
- `src/api/factories/` — API JSON payload builders using `@faker-js/faker` (`*.factory.ts`)
- `src/api/requests/` — HTTP request wrappers over `APIRequestContext` (`*.api.request.ts`)
- `src/api/steps/` — Multi-step business API operations (`*.api.steps.ts`)
- `src/ui/pages/` — Page Object classes (`*.page.ts`)
- `src/ui/components/` — Reusable UI components (`*.component.ts`)
- `src/ui/models/` — UI domain form models (`*.model.ts`)
- `src/ui/factories/` — UI form data builders (`*.factory.ts`)
- `src/fixtures/` — Split Playwright fixtures merged in `test.fixture.ts` (`*.fixture.ts`)
- `src/data/` — Shared static constants, enums, seed values
- `src/utils/` — Stateless helpers
- `tests/{unit,api,ui,e2e}/` — Test specs only (`*.spec.ts`)
- `docs/openapi/` — OpenAPI/Swagger specs (`OPENAPI_SPEC` in `.env`)
- `docs/scenarios/{api,ui,e2e}/` — Agent-generated test scenario plans

## Separation & Fixtures

- `src/` contains reusable code only — never test scenarios.
- `tests/` contains spec files and scenario-level assertions only.
- Use path aliases (`@api/*`, `@ui/*`, `@fixtures/*`, `@data/*`, `@utils/*`) instead of deep relative imports.
- API, UI, and E2E tests always import `test` and `expect` from `@fixtures/test.fixture` (merged via `mergeTests`) once refactored.
- Load environment variables from `.env` via `dotenv`; never commit `.env` and always keep `.env.example` in sync.

## Unit Tests (`tests/unit/`)

- Unit-test the logic of the test project itself when it can be wrong on its own: parsers, calculations, date and price helpers, data builders with rules, and Zod schemas with refinements.
- Do not unit-test Page Objects, constants, plain request wrappers, or third-party libraries. The API and UI tests cover those.
- Import `test` and `expect` directly from `@playwright/test`. Never use `page`, `context`, `browser`, `request`, or the network, so the project runs without a browser.
- Test the application's own code in its own repository and runner, not here.
- Run them with `npm run test:unit`, first and before the slower projects in CI.

## Known Application Defects

- Keep the correct assertion and call `test.fail(true, 'BUG: ...')` right before it. The run stays green and turns red once the bug is fixed.
- Use `test.fixme()` only when running the test is unsafe or very slow.

## Emoji

Use emoji where they help someone scan, at most one per line:

- **Yes:** console logs, section headings in the README and other project docs, scenario files, work summaries, and review verdicts (✅ pass, ⚠️ warning, ❌ failure).
- **No:** file and directory names, code identifiers, Playwright project names, tags, npm scripts, test titles, test data, and assertion messages. These get typed, filtered, or compared.

## Strict TypeScript & Execution

- Strict TypeScript: no `any`, explicit return types on public methods, `readonly` for immutable fields.
- Chromium is the only browser for tests and for live UI inspection. Do not add Firefox, WebKit, or branded-browser projects unless the user asks.
- Prefer npm scripts (`npm test`, `npm run test:unit`, `npm run test:api`, `npm run test:ui`, `npm run test:e2e`) over raw CLI commands.

---

## Rule: playwright-ui

**Applies to:** `tests/ui/**/*.spec.ts`, `src/ui/**/*.ts`

# Playwright UI Testing Rules

## Page Object Model

- Use Page Objects (`*.page.ts`) and Components (`*.component.ts`) for all page-level interactions.
- Inject Page Objects via fixtures (`pages.fixture.ts`); avoid `new SomePage(page)` inside refactored tests.
- Keep assertions inside spec files, never inside Page Objects.
- Keep selectors out of test specs once a Page Object exists.

## Locator Priority

Always prefer Playwright built-in semantic locators in this exact order:

1. `getByRole` — preferred for interactive elements
2. `getByLabel` — form fields
3. `getByPlaceholder`
4. `getByText`
5. `getByTestId`
6. `locator('css')` — last resort when no semantic locator applies

Never use XPath, brittle CSS chains, or `nth-child` selectors.

## Auto-Retrying Assertions & Waits

- Always use web-first auto-retrying assertions (`toBeVisible`, `toHaveText`, `toHaveValue`, `toHaveURL`, `toBeEnabled`, `toBeChecked`).
- Avoid asserting on resolved `.textContent()` or `.innerText()` values that bypass auto-retry.
- Never use `waitForTimeout()`.
- Use `expect.soft()` when multiple independent assertions should execute before failing.
- Add failure context messages when intent is not obvious: `expect(banner, 'should show success banner').toBeVisible()`.

---

## Rule: playwright-api

**Applies to:** `tests/api/**/*.spec.ts`, `src/api/**/*.ts`

# Playwright API Testing Rules

- Never use Page Objects or browser `page` fixtures in API tests.
- Use `OPENAPI_SPEC` (from `.env`) as the single source of truth for endpoints, schemas, and validations.
- Reuse `APIRequest`, `<Resource>APIRequest`, and `<Resource>APISteps` injected via `api.fixture.ts`.
- Import HTTP status codes from `@api/consts/http.status.codes.const` and URLs from `@api/consts/api.endpoints.const`.
- Assert exact status codes (`expect(response.status()).toBe(HTTP_200_OK)`), never rely on `response.ok()` alone.
- Validate status code, key response body fields, critical headers, and runtime response schemas using `zod`.
- Keep API setup and teardown fast, deterministic, and independent per test.

---

## Rule: playwright-e2e

**Applies to:** `tests/e2e/**/*.spec.ts`

# Playwright E2E Testing Rules

- Keep E2E tests focused on critical business flows only.
- Always follow the hybrid flow: **API Setup → Verify Setup → UI Action → Verify UI → Verify API → API Cleanup**.
- Never use UI for test data setup when an API endpoint exists.
- Always verify final persisted state through both UI and API — UI verification alone is insufficient.
- Every test must be fully independent with no shared mutable state and mandatory API cleanup.
- Group related scenarios with `test.describe()` and tag appropriately (`@smoke`, `@regression`).
- Never hardcode URLs or credentials; rely on `baseURL` and `.env`.
