---
name: security-authz-matrix
title: Build Authorization Matrix
description: "Generate a role-by-endpoint authorization matrix from OpenAPI/routes to systematically verify 401/403, IDOR/BOLA, and vertical escalation boundaries."
agent: security-test-engineer
inputs:
  spec: "OpenAPI spec path or list of endpoints and roles in scope"
---

Load `testing-application-security` and `resources/authz-matrix-template.md`. Confirm Phase 0 authorization details, then generate a complete role-by-endpoint authorization matrix for `spec` highlighting high-risk IDOR, BOLA, BFLA, and mass-assignment checks.
