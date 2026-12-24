---
description: UI testing standards for Playwright — Page Object Model discipline, locator priority, web-first assertions, and anti-flakiness rules.
applyTo:
  - "tests/ui/**/*.spec.ts"
  - "src/ui/**/*.ts"
---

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
