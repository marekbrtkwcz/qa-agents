---
name: bug-report
description: Turn observed failure details, logs, or reproduction notes into a clear, developer-ready bug report.
user-invocable: true
disable-model-invocation: true
argument-hint: "[details]"
---

# Write Actionable Bug Report

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `details`: Observed issue, environment, logs, or failing test reference

Load the `reporting-bugs` skill and produce a structured, actionable bug report with:
- Clear title, severity/priority rationale, environment details
- Minimal deterministic reproduction steps
- Expected vs actual behavior
- Supporting evidence (error logs, network/API payloads, screenshots/traces)
