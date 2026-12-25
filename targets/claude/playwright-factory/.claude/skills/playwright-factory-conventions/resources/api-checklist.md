# API Test Review Checklist

## Critical Errors (Must Fix)
1. **Hardcoded URLs or secrets** — must use `API_ENDPOINTS` (`@api/consts/api.endpoints.const`) and `.env`. A missing variable must raise a clear error, never fall back to a default such as `localhost`.
2. **Magic status numbers** — must use `HTTP_*` constants from `@api/consts/http.status.codes.const`.
3. **Weak status assertion** — `expect(response.ok()).toBeTruthy()` alone is insufficient; assert exact status code.
4. **Missing schema validation** — response body must be validated with a `zod` schema for schema/contract tests.
5. **Direct `request.newContext()` or raw `request` calls in refactored tests** — must use injected `apiRequest` / `<Resource>APIRequest` / `<Resource>APISteps` fixtures.
6. **Missing cleanup or shared mutable state** — tests must clean up created records and remain order-independent.
7. **Missing `await`** or **control flow logic (`if`/`for`/`while`/`switch`)** inside tests.
8. **Hidden or unmarked application defects** — an expected value that matches wrong behavior, or `test.fail()` without a reason or placed before the setup.

## Quality Issues (Should Fix)
9. **Hardcoded test data** — replace with `@faker-js/faker` factories in `src/api/factories/`.
10. **Mixed concerns** — schema validation, positive scenarios, and negative validations should remain cleanly separated.
11. **Strict TypeScript violations** — `any`, missing return types on public methods, mutable fields that should be `readonly`.
12. **Missing `test.describe()`** or inconsistent test naming (must start with `should`).
