## QA Automation Rules

Before creating or editing a file that matches a pattern below, read the linked rule file and follow it.
Load a rule file only when a matching file is in scope.

| Files | Rule | Scope |
| --- | --- | --- |
| `tests/security/**`<br>`**/*.security.spec.ts` | [security-testing](.opencode/rules/security-testing.md) | Security testing guardrails for QA — mandatory authorization gate, synthetic accounts only, no destructive payloads, and no secrets in code. |
