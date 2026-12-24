## QA Automation Rules

Before creating or editing a file that matches a pattern below, read the linked rule file and follow it.
Load a rule file only when a matching file is in scope.

| Files | Rule | Scope |
| --- | --- | --- |
| `perf/**/*.js`<br>`perf/**/*.ts`<br>`**/*.k6.js`<br>`**/*.k6.ts` | [k6-performance](.opencode/rules/k6-performance.md) | Grafana k6 performance test standards — tagged requests, SLO thresholds, realistic pacing, SharedArray data, and no hardcoded secrets. |
