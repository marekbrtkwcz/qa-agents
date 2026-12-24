---
name: security-authz-matrix
description: Generate a role-by-endpoint authorization matrix from OpenAPI/routes to systematically verify 401/403, IDOR/BOLA, and vertical escalation boundaries.
user-invocable: true
disable-model-invocation: true
argument-hint: "[spec]"
---

# Build Authorization Matrix

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `spec`: OpenAPI spec path or list of endpoints and roles in scope

## Execution

Delegate this task to the `security-test-engineer` agent (`security_test_engineer` in Codex). If that agent is not available in your tool, execute the steps below directly.

Load `testing-application-security` and `resources/authz-matrix-template.md`. Confirm Phase 0 authorization details, then generate a complete role-by-endpoint authorization matrix for `spec` highlighting high-risk IDOR, BOLA, BFLA, and mass-assignment checks.
