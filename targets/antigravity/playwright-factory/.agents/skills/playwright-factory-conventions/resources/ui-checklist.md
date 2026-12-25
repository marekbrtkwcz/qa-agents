# UI Test Review Checklist

## Critical Errors (Must Fix)
1. **Missing `test.describe()`** wrapping test cases.
2. **Missing Page Objects (in refactored tests)** — raw `page.getByRole(...)` inside spec files instead of Page Object methods.
3. **Missing Fixtures (in refactored tests)** — `new SomePage(page)` inside specs instead of fixture injection from `@fixtures/test.fixture`.
4. **Hardcoded URLs or test data** — must use `baseURL` and UI factories (`src/ui/factories/`).
5. **Missing assertions** or **non-retrying assertions** (asserting on `.textContent()` / `.innerText()` instead of web-first `expect(locator).toHaveText()`).
6. **Flaky waits** — `waitForTimeout()`, arbitrary sleeps, XPath, or brittle CSS / `nth-child` chains.
7. **Missing `await`** or **control flow logic (`if`/`for`/`while`/`switch`)** inside test bodies.
8. **Hidden or unmarked application defects** — an expected value that matches wrong behavior, or `test.fail()` without a reason or placed before the setup.

## Quality Issues (Should Fix)
9. **Assertions inside Page Objects** — assertions belong in spec files, not Page Objects.
10. **Locator priority violation** — must follow `getByRole` → `getByLabel` → `getByPlaceholder` → `getByText` → `getByTestId` → CSS.
11. **Missing component extraction** — repeated UI widgets (modals, navbars, tables) belong in `src/ui/components/`.
12. **Strict TypeScript violations** — `any`, missing return types, missing `readonly` on locator fields.
