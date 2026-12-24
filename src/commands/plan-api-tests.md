---
name: plan-api-tests
title: Plan API Tests from OpenAPI
description: "Generate 3 automation-ready API test scenario files (schema, positive, negative) from OPENAPI_SPEC for a given HTTP method and endpoint."
agent: api-test-planner
inputs:
  endpoint: "HTTP method and path (e.g. POST /books)"
---

Plan automation-ready API test scenarios for the requested endpoint using `OPENAPI_SPEC` from `.env`. Save the 3 scenario files under `docs/scenarios/api/`.
