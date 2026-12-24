---
description: API testing standards for Playwright — APIRequest wrapper, OpenAPI source of truth, HTTP status constants, and Zod schema validation.
applyTo:
  - "tests/api/**/*.spec.ts"
  - "src/api/**/*.ts"
---

# Playwright API Testing Rules

- Never use Page Objects or browser `page` fixtures in API tests.
- Use `OPENAPI_SPEC` (from `.env`) as the single source of truth for endpoints, schemas, and validations.
- Reuse `APIRequest`, `<Resource>APIRequest`, and `<Resource>APISteps` injected via `api.fixture.ts`.
- Import HTTP status codes from `@api/consts/http.status.codes.const` and URLs from `@api/consts/api.endpoints.const`.
- Assert exact status codes (`expect(response.status()).toBe(HTTP_200_OK)`), never rely on `response.ok()` alone.
- Validate status code, key response body fields, critical headers, and runtime response schemas using `zod`.
- Keep API setup and teardown fast, deterministic, and independent per test.
