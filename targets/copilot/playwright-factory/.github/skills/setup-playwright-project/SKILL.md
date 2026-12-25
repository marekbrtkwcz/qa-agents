---
name: setup-playwright-project
description: "Set up a production-ready Playwright + TypeScript test automation project from scratch. Creates the layered src/{api,ui,fixtures,data,utils} and tests/{unit,api,ui,e2e} layout, tsconfig path aliases, npm scripts, Biome, dotenv, faker, zod, HTTP status constants, APIRequest wrapper, split+merged fixtures with request logger, playwright.config.ts projects, .gitignore, and .env templates. Use when initializing or scaffolding a new Playwright TypeScript repository."
user-invocable: true
---

# Setup Playwright + TypeScript Project

Follow these steps in order without skipping any step. Reference `./resources/templates.md` for the exact boilerplate contents of every file.

## Step 1: Create Directory Structure

Create the following directories (with `.gitkeep` in empty leaf directories):

- `src/api/{consts,models,factories,requests,steps}`
- `src/ui/{pages,components,models,factories}`
- `src/{fixtures,data,utils}`
- `tests/{unit,api,ui,e2e}`
- `docs/openapi`
- `docs/scenarios/{api,ui,e2e}`

## Step 2: Install Dependencies

If there is no `package.json`, run `npm init -y` first. Keep an existing `"type"` field as it is: the templates work with both CommonJS and ES modules.

```bash
npm install -D @playwright/test typescript @types/node @biomejs/biome npm-check-updates dotenv @faker-js/faker zod
npx playwright install chromium
npx -y @playwright/mcp@latest install-browser chromium
```

Chromium is the only browser this setup uses. The second command is needed because the Playwright MCP server ships its own Playwright version, which expects its own Chromium build. Both builds change with new Playwright versions: `npm run deps:update` updates the packages and both browsers, and `npm run browsers:install` only the browsers, for example after cloning the project.

If Chromium later fails to start on Linux because of missing system libraries, tell the user to run `npx playwright install-deps chromium`, which needs administrator rights.

## Step 3: Configure `tsconfig.json`, `biome.json` & `package.json`

1. Create `tsconfig.json` from the template: strict mode, `module: "ESNext"`, `moduleResolution: "Bundler"`, `noEmit`, and the path aliases (`@api/*`, `@ui/*`, `@data/*`, `@utils/*`, `@fixtures/*`). Do **not** switch to `NodeNext` (it rejects the extensionless alias imports in ES module projects) or add the deprecated `baseUrl`.
2. Create `biome.json` from the template. Biome formats and lints. It reports `waitForTimeout`, `networkidle`, `page.pause()`, `test.only`, and un-awaited `expect(...)` assertions. It does **not** reliably report an un-awaited action such as `page.click()` inside a test, so keep checking those in review. Keep the `files.includes` list: without it, Biome would also rewrite the agent and skill files of your AI tools. If the project already uses another formatter or linter, ask before replacing it.
3. Merge the npm scripts into the existing `package.json`. Never replace the whole file.

## Step 4: Configure `playwright.config.ts` & `.gitignore`

1. Create `playwright.config.ts` from the template. It loads `.env` and defines four projects: `unit` (`./tests/unit`, no browser), `api` (`./tests/api`, `API_URL`), `ui` (`./tests/ui`, `UI_URL`), and `e2e` (`./tests/e2e`, `UI_URL`).
2. If a config already exists, keep the user's settings and add only what is missing.
3. Ensure `.gitignore` ignores `.env`, `node_modules/`, `playwright-report/`, `test-results/`, `.playwright-mcp/`.

## Step 5: Create Base API & Fixture Infrastructure

Using `./resources/templates.md`, create:

1. `src/api/consts/http.status.codes.const.ts`
2. `src/api/consts/api.endpoints.const.ts`
3. `src/api/requests/api.request.ts`
4. `src/utils/redact.ts` and its test `tests/unit/redact.spec.ts`
5. `src/fixtures/api.logger.fixture.ts`
6. `src/fixtures/api.fixture.ts`
7. `src/fixtures/pages.fixture.ts`
8. `src/fixtures/test.fixture.ts` (pure `mergeTests` entry point)

The logger hides passwords, tokens, and keys in URLs, headers, and bodies before it prints or attaches anything. When the API uses other secret names, add them to `SECRET_NAME` in `redact.ts` with a test. This does **not** cover Playwright's own traces and HTML report steps, which record requests as they are, so use synthetic accounts and short-lived tokens.

## Step 6: Create Environment Templates

Create `.env` (local, untracked) and `.env.example` (committed) with `UI_URL`, `API_URL`, `API_LOGGER=fail-only` (`off | console | report | all | fail-only`), and `OPENAPI_SPEC=docs/openapi/YOUR_API_SPEC.openapi.json`.

## Step 7: Install and Update Everything (Mandatory)

Always finish with this step, also when the packages were already installed in Step 2 or the project existed before:

```bash
npm run deps:update
```

It raises every package to its latest version, runs `npm install`, and installs both Chromium builds. The setup is not complete until it exits without errors. If it fails, report the error and the command to run, and do not call the project ready.

## Verification

1. Run `npm run format` once.
2. Run `npm run typecheck`, `npm run lint`, `npm run test:list`, and `npm run test:unit`. All four must exit without errors.
3. In the final summary, state the result of Step 7 (packages and both browsers) and of each check.
