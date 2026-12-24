---
name: security-api-audit
description: Audit API endpoints for OWASP API Security Top 10 risks and generate safe Playwright negative security regression tests.
user-invocable: true
disable-model-invocation: true
argument-hint: "[target]"
---

# API Security Audit & Playwright Negative Tests

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `target`: API resource or OpenAPI endpoints in scope

## Execution

Delegate this task to the `security-test-engineer` agent (`security_test_engineer` in Codex). If that agent is not available in your tool, execute the steps below directly.

Load `testing-application-security` and `resources/playwright-security-patterns.md`. After confirming Phase 0 authorization, audit `target` for broken access control, auth/session issues, security headers, and error/data leakage, and propose or generate `tests/security/*.security.spec.ts` regression tests.
