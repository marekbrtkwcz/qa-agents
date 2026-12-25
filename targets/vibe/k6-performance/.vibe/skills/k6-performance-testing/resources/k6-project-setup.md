# Grafana k6 TypeScript Project Bootstrap

Use these templates when adding a `perf/` suite to a repository (standalone or alongside Playwright). Modern `k6` executes `.ts` files natively.

## 1. Pre-flight Check (OS-Aware) & Types

Before running tests, verify `k6` is installed and supports `k6 x mcp` + native TypeScript:

```bash
k6 version
```

The MCP server (`k6 x mcp`) needs k6 1.7.0 or later. k6 downloads the MCP extension the first time it runs, so the first start is slower and needs network access.

If `k6` is missing or outdated, instruct the user with the command matching their OS:

| OS | Install | Upgrade |
| --- | --- | --- |
| **Windows** | `winget install GrafanaLabs.k6` (or `choco install k6`) | `winget upgrade GrafanaLabs.k6` |
| **macOS** | `brew install k6` | `brew upgrade k6` |
| **Linux (Debian/Ubuntu)** | Grafana APT repo + `sudo apt install k6` | `sudo apt update && sudo apt upgrade k6` |
| **Linux (Fedora/RHEL)** | Grafana RPM repo + `sudo dnf install k6` | `sudo dnf upgrade k6` |

Add TypeScript types to the project:

```bash
npm install -D @types/k6
```

Ensure `perf/reports/` is listed in `.gitignore`.

## 2. `package.json` Scripts

```json
{
  "scripts": {
    "perf:smoke": "k6 run --vus 1 --iterations 1 perf/scenarios/smoke.k6.ts",
    "perf:load": "K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PORT=-1 K6_WEB_DASHBOARD_EXPORT=perf/reports/load-report.html k6 run --summary-export=perf/reports/load-summary.json perf/scenarios/load.k6.ts"
  }
}
```

> `K6_WEB_DASHBOARD_PORT=-1` runs the dashboard headless (no port `5665` listener, ideal for CI). For runs shorter than 30s, set `K6_WEB_DASHBOARD_PERIOD=1s` so charts render in the exported HTML report.

## 3. `perf/config/env.ts`

```ts
export const PERF_CONFIG = {
  baseUrl: __ENV.BASE_URL ?? 'http://localhost:3000',
  apiToken: __ENV.API_TOKEN ?? '',
} as const;

export const DEFAULT_THRESHOLDS = {
  http_req_failed: ['rate<0.005'],
  http_req_duration: ['p(95)<500', 'p(99)<1200'],
};
```

## 4. `perf/lib/http.ts`

```ts
import http, { type RefinedResponse, type ResponseType } from 'k6/http';
import { PERF_CONFIG } from '../config/env.ts';

export function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...(PERF_CONFIG.apiToken ? { Authorization: `Bearer ${PERF_CONFIG.apiToken}` } : {}),
    ...extra,
  };
}

export function apiGet(path: string, tagName: string): RefinedResponse<ResponseType> {
  return http.get(`${PERF_CONFIG.baseUrl}${path}`, {
    headers: authHeaders(),
    tags: { name: tagName },
  });
}

export function apiPost(path: string, payload: unknown, tagName: string): RefinedResponse<ResponseType> {
  return http.post(`${PERF_CONFIG.baseUrl}${path}`, JSON.stringify(payload), {
    headers: authHeaders(),
    tags: { name: tagName },
  });
}
```

## 5. `perf/scenarios/smoke.k6.ts`

```ts
import { check } from 'k6';
import type { Options } from 'k6/options';
import { apiGet } from '../lib/http.ts';

export const options: Options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    http_req_failed: ['rate==0'],
    'http_req_duration{name:GET /health}': ['p(95)<300'],
  },
};

export default function (): void {
  const res = apiGet('/health', 'GET /health');
  check(res, {
    'health returns 200': (r) => r.status === 200,
  });
}
```
