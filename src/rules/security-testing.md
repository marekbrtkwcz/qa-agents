---
description: Security testing guardrails for QA — mandatory authorization gate, synthetic accounts only, no destructive payloads, and no secrets in code.
applyTo:
  - "tests/security/**"
  - "**/*.security.spec.ts"
---

# Security Testing Rules (QA Scope)

- **Authorization Gate:** Never run security tests against any target without explicit authorization and non-production scope.
- **Synthetic accounts only:** Load synthetic test tokens/credentials from `.env` — never hardcode secrets or use real customer accounts.
- **Observe, do not exploit:** Assert expected `401`/`403`/`400`/`422` rejections and absence of stack traces or sensitive field leaks without destructive or DoS payloads.
- Tag security specs with `@security` so they can be run selectively in CI.
