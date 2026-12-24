---
name: security-api-audit
title: API Security Audit & Playwright Negative Tests
description: "Audit API endpoints for OWASP API Security Top 10 risks and generate safe Playwright negative security regression tests."
agent: security-test-engineer
inputs:
  target: "API resource or OpenAPI endpoints in scope"
---

Load `testing-application-security` and `resources/playwright-security-patterns.md`. After confirming Phase 0 authorization, audit `target` for broken access control, auth/session issues, security headers, and error/data leakage, and propose or generate `tests/security/*.security.spec.ts` regression tests.
