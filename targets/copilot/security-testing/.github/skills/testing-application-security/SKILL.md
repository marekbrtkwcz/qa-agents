---
name: testing-application-security
description: "Applies OWASP Web & API Security Top 10 testing within a QA tester scope: mandatory Phase 0 authorization gate, role-by-endpoint authorization matrices, IDOR/BOLA/BFLA checks, mass assignment, session & cookie hygiene, security headers, safe input validation observation, and automated Playwright negative security checks."
argument-hint: "Target system URL, written authorization, roles/permissions in scope, and environment (staging by default)"
user-invocable: true
---

# Testing Application & API Security (QA Scope)

Systematic verification that an application enforces its security boundaries — **not** destructive penetration testing or exploitation.

> **Mandatory Phase 0 Gate:** Never probe or run security tests against any system without explicit written authorization, defined scope, synthetic test accounts only, and a non-production environment (unless production is explicitly approved in writing). If any of these is missing, **STOP** and ask.

## Operating Principles

- **Observe, never exploit.** Confirm a vulnerability class with the minimal non-destructive request, then stop and report.
- **The server decides.** Hiding a button in the UI proves nothing — verify every rule directly at the API layer.
- **Systematic beats clever.** A complete role-by-endpoint authorization matrix catches more critical defects (IDOR / BOLA / BFLA) than exotic payloads.
- **Synthetic data only.** Never touch real user accounts or exfiltrate real customer data.
- **Safe reporting.** Report confirmed security defects through the team's private security channel, not public issue trackers.

## Workflow

### Phase 0: Authorization Gate
Verify and record: written authorization, environment (staging/local), exact host/endpoint scope, prohibited actions (no DoS, no third-party targets, no real customer data), and synthetic test accounts.

### Phase 1: Map the Attack Surface
From `OPENAPI_SPEC`, routes, and observed traffic, list:
- All API endpoints (especially endpoints not linked in the UI)
- Roles, permissions, and tenant boundaries
- Auth mechanisms (JWT, session cookies, API keys, OAuth)
- User inputs (forms, query params, headers, uploads) and data outputs (exports, responses)

### Phase 2: Role-by-Endpoint Authorization Matrix
Use `./resources/authz-matrix-template.md` to test every role against every protected endpoint directly at the API:
- **Unauthenticated (401)** vs **Unauthorized role (403)**
- **IDOR / BOLA (Horizontal escalation):** User A accessing or modifying User B's resource ID
- **BFLA (Vertical escalation):** Standard user calling admin endpoints
- **Method confusion:** `GET` protected, `PUT`/`PATCH`/`DELETE` unchecked
- **Mass assignment:** Injecting privileged fields (`role: "admin"`, `isVerified: true`) into update payloads

### Phase 3: Session, Auth & Header Hygiene
- Server-side session invalidation on logout, password change, and role revocation
- Token expiration enforced server-side
- Cookie flags: `HttpOnly`, `Secure`, `SameSite`
- Security headers: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `X-Frame-Options` / `frame-ancestors`
- Account enumeration resistance on login / reset endpoints

### Phase 4: Safe Input Validation & Data Exposure Checks
- Verify malformed types, oversized strings, and unexpected fields return clean `400`/`422` without stack traces, SQL fragments, or internal paths
- Verify sensitive fields (password hashes, tokens, PII of other users) never leak in API responses or error bodies

### Phase 5: Automate Regression Checks in Playwright
Encode authorized negative security checks into `tests/security/*.security.spec.ts` using `./resources/playwright-security-patterns.md` so access-control regressions are caught in CI.
