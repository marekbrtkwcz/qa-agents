---
name: a11y-audit
description: Audit a live webpage or UI component against WCAG 2.2 guidelines using Playwright MCP and report prioritized accessibility defects.
user-invocable: true
disable-model-invocation: true
argument-hint: "[url]"
---

# Accessibility Audit (WCAG 2.2)

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `url`: Target URL or page/component to audit

Load the `auditing-accessibility` skill and audit `url` (using Playwright MCP to inspect the live DOM, accessibility tree, keyboard navigation, focus states, labels, landmarks, and contrast). Deliver a prioritized report with concrete HTML/ARIA remediation steps.
