---
name: setup-playwright-project
description: "Set up a production-ready Playwright + TypeScript test automation project from scratch. Creates the layered src/{api,ui,fixtures,data,utils} and tests/{api,ui,e2e} layout, tsconfig path aliases, npm scripts, dotenv, chalk, faker, zod, HTTP status constants, APIRequest wrapper, split+merged fixtures with request logger, playwright.config.ts projects, .gitignore, and .env templates. Use when initializing or scaffolding a new Playwright TypeScript repository."
user-invocable: true
---

# Setup Playwright + TypeScript Project

Follow these steps in order without skipping any step. Reference `./resources/templates.md` for the exact boilerplate contents of every file.

## Step 1: Create Directory Structure

Create the following directories (with `.gitkeep` in empty leaf directories):

- `src/api/{consts,models,factories,requests,steps}`
- `src/ui/{pages,components,models,factories}`
- `src/{fixtures,data,utils}`
- `tests/{api,ui,e2e}`
- `docs/openapi`
- `docs/scenarios/{api,ui,e2e}`

## Step 2: Configure `tsconfig.json` & `package.json`

1. Create `tsconfig.json` with strict mode, `target: "ES2023"`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`, and path aliases (`@api/*`, `@ui/*`, `@data/*`, `@utils/*`, `@fixtures/*`) — do **not** add deprecated `baseUrl`.
2. Add Prettier config and standard npm test scripts (`test`, `test:list`, `test:ui`, `test:api`, `test:e2e`, `test:all`, `test:headed`, `test:debug`, `test:report`) to `package.json`.

## Step 3: Install Core Dependencies

```bash
npm install dotenv @faker-js/faker zod
npm install chalk@^4.1.2 # if CommonJS, or chalk if ESM
```

## Step 4: Configure `playwright.config.ts` & `.gitignore`

1. Load `.env` via `dotenv.config(...)` at the top of `playwright.config.ts`.
2. Replace default browser projects with three scoped projects: `api` (`./tests/api`, `API_URL`), `ui` (`./tests/ui`, `UI_URL`), and `e2e` (`./tests/e2e`, `UI_URL`).
3. Ensure `.gitignore` ignores `.env`, `node_modules/`, `playwright-report/`, `test-results/`, `.playwright-mcp/`.

## Step 5: Create Base API & Fixture Infrastructure

Using `./resources/templates.md`, create:

1. `src/api/consts/http.status.codes.const.ts`
2. `src/api/consts/api.endpoints.const.ts`
3. `src/api/requests/api.request.ts`
4. `src/fixtures/api.logger.fixture.ts`
5. `src/fixtures/api.fixture.ts`
6. `src/fixtures/pages.fixture.ts`
7. `src/fixtures/test.fixture.ts` (pure `mergeTests` entry point)

## Step 6: Create Environment Templates

Create `.env` (local, untracked) and `.env.example` (committed) with `UI_URL`, `API_URL`, `LOGGER=true`, and `OPENAPI_SPEC=docs/openapi/YOUR_API_SPEC.openapi.json`.

## Verification

Run `npx tsc --noEmit` and `npm run test:list` to confirm the project compiles cleanly and Playwright discovers the configured projects.
