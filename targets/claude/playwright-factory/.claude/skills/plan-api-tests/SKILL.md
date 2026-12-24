---
name: plan-api-tests
description: Generate 3 automation-ready API test scenario files (schema, positive, negative) from OPENAPI_SPEC for a given HTTP method and endpoint.
user-invocable: true
disable-model-invocation: true
argument-hint: "[endpoint]"
---

# Plan API Tests from OpenAPI

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `endpoint`: HTTP method and path (e.g. POST /books)

## Execution

Delegate this task to the `api-test-planner` agent (`api_test_planner` in Codex). If that agent is not available in your tool, execute the steps below directly.

Plan automation-ready API test scenarios for the requested endpoint using `OPENAPI_SPEC` from `.env`. Save the 3 scenario files under `docs/scenarios/api/`.
