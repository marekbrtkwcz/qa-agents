---
description: Core Playwright + TypeScript project architecture, directory layout, path aliases, naming conventions, fixtures, and strict TypeScript standards.
applyTo:
  - "src/**/*.ts"
  - "tests/**/*.ts"
  - "playwright.config.ts"
---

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
- `tests/{api,ui,e2e}/` — Test specs only (`*.spec.ts`)
- `docs/openapi/` — OpenAPI/Swagger specs (`OPENAPI_SPEC` in `.env`)
- `docs/scenarios/{api,ui,e2e}/` — Agent-generated test scenario plans

## Separation & Fixtures

- `src/` contains reusable code only — never test scenarios.
- `tests/` contains spec files and scenario-level assertions only.
- Use path aliases (`@api/*`, `@ui/*`, `@fixtures/*`, `@data/*`, `@utils/*`) instead of deep relative imports.
- Tests always import `test` and `expect` from `@fixtures/test.fixture` (merged via `mergeTests`) once refactored.
- Load environment variables from `.env` via `dotenv`; never commit `.env` and always keep `.env.example` in sync.

## Strict TypeScript & Execution

- Strict TypeScript: no `any`, explicit return types on public methods, `readonly` for immutable fields.
- Chromium is the only browser for tests and for live UI inspection. Do not add Firefox, WebKit, or branded-browser projects unless the user asks.
- Prefer npm scripts (`npm test`, `npm run test:api`, `npm run test:ui`, `npm run test:e2e`) over raw CLI commands.
