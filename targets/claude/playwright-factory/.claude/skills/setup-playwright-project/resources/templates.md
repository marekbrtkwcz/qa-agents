# Playwright + TypeScript Project Templates

## `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "noEmit": true,
    "paths": {
      "@api/consts/*": ["./src/api/consts/*"],
      "@api/requests/*": ["./src/api/requests/*"],
      "@api/factories/*": ["./src/api/factories/*"],
      "@api/models/*": ["./src/api/models/*"],
      "@api/steps/*": ["./src/api/steps/*"],
      "@ui/pages/*": ["./src/ui/pages/*"],
      "@ui/components/*": ["./src/ui/components/*"],
      "@ui/models/*": ["./src/ui/models/*"],
      "@ui/factories/*": ["./src/ui/factories/*"],
      "@data/*": ["./src/data/*"],
      "@utils/*": ["./src/utils/*"],
      "@fixtures/*": ["./src/fixtures/*"]
    },
    "types": ["node", "@playwright/test"],
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*", "tests/**/*", "playwright.config.ts"]
}
```

## `biome.json`

```json
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true
  },
  "files": {
    "includes": ["src/**", "tests/**", "perf/**", "*.ts", "biome.json", "package.json", "tsconfig.json"]
  },
  "formatter": {
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 120
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single"
    }
  },
  "linter": {
    "domains": {
      "playwright": "recommended",
      "test": "recommended"
    },
    "rules": {
      "preset": "recommended",
      "nursery": {
        "noFloatingPromises": "error",
        "usePlaywrightWebFirstAssertions": "error"
      },
      "suspicious": {
        "noFocusedTests": "error",
        "noPlaywrightForceOption": "error",
        "noPlaywrightNetworkidle": "error",
        "noPlaywrightPagePause": "error",
        "noPlaywrightWaitForNavigation": "error",
        "noPlaywrightWaitForTimeout": "error"
      }
    }
  }
}
```

## `package.json` Scripts

```json
{
  "scripts": {
    "test": "playwright test",
    "test:list": "playwright test --list --pass-with-no-tests",
    "test:unit": "playwright test --project=unit",
    "test:ui": "playwright test tests/ui --project=ui",
    "test:api": "playwright test tests/api --project=api",
    "test:e2e": "playwright test tests/e2e --project=e2e",
    "test:all": "playwright test --project=unit --project=api --project=ui --project=e2e",
    "test:headed": "playwright test --headed",
    "test:debug": "playwright test --debug",
    "test:report": "playwright show-report",
    "typecheck": "tsc --noEmit",
    "lint": "biome check .",
    "format": "biome check --write .",
    "deps:check": "ncu",
    "deps:update": "ncu -u && npm install && npm run browsers:install",
    "browsers:install": "playwright install chromium && npx -y @playwright/mcp@latest install-browser chromium"
  }
}
```

## `src/api/consts/http.status.codes.const.ts`

```ts
export const HTTP_200_OK = 200;
export const HTTP_201_CREATED = 201;
export const HTTP_202_ACCEPTED = 202;
export const HTTP_204_NO_CONTENT = 204;

export const HTTP_400_BAD_REQUEST = 400;
export const HTTP_401_UNAUTHORIZED = 401;
export const HTTP_403_FORBIDDEN = 403;
export const HTTP_404_NOT_FOUND = 404;
export const HTTP_405_METHOD_NOT_ALLOWED = 405;
export const HTTP_409_CONFLICT = 409;
export const HTTP_422_UNPROCESSABLE_ENTITY = 422;
export const HTTP_429_TOO_MANY_REQUESTS = 429;

export const HTTP_500_INTERNAL_SERVER_ERROR = 500;
export const HTTP_502_BAD_GATEWAY = 502;
export const HTTP_503_SERVICE_UNAVAILABLE = 503;
```

## `src/api/consts/api.endpoints.const.ts`

```ts
export const API_BASE_URL = process.env.API_URL ?? 'http://localhost:3000';

export const API_ENDPOINTS = {
  // resource: {
  //   base: `${API_BASE_URL}/resource`,
  //   byId: (id: number | string) => `${API_BASE_URL}/resource/${id}`,
  // },
};
```

## `src/api/requests/api.request.ts`

```ts
import type { APIRequestContext, APIResponse } from '@playwright/test';

export type APIPayload = Record<string, unknown> | unknown[];
export type RequestHeaders = Record<string, string>;
export type QueryParams = Record<string, string | number | boolean>;

export class APIRequest {
  constructor(private readonly api: APIRequestContext) {}

  async get(endpoint: string, params?: QueryParams, headers: RequestHeaders = {}): Promise<APIResponse> {
    return this.api.get(endpoint, { params, headers });
  }

  async post(endpoint: string, payload?: APIPayload, headers: RequestHeaders = {}): Promise<APIResponse> {
    return this.api.post(endpoint, { data: payload, headers });
  }

  async put(endpoint: string, payload?: APIPayload, headers: RequestHeaders = {}): Promise<APIResponse> {
    return this.api.put(endpoint, { data: payload, headers });
  }

  async patch(endpoint: string, payload?: APIPayload | FormData, headers: RequestHeaders = {}): Promise<APIResponse> {
    const isFormData = payload instanceof FormData;
    return this.api.patch(endpoint, {
      ...(isFormData ? { multipart: payload } : { data: payload }),
      headers,
    });
  }

  async delete(endpoint: string, headers: RequestHeaders = {}): Promise<APIResponse> {
    return this.api.delete(endpoint, { headers });
  }

  async head(endpoint: string, headers: RequestHeaders = {}): Promise<APIResponse> {
    return this.api.head(endpoint, { headers });
  }

  async options(endpoint: string, headers: RequestHeaders = {}): Promise<APIResponse> {
    return this.api.fetch(endpoint, { method: 'OPTIONS', headers });
  }
}
```

## `src/fixtures/api.logger.fixture.ts`

```ts
import { type APIRequestContext, type APIResponse, type TestInfo, test as base } from '@playwright/test';

type LoggerMode = 'off' | 'console' | 'report' | 'all' | 'fail-only';

interface ApiLogEntry {
  method: string;
  url: string;
  status: number;
  elapsedMs: number;
  requestHeaders?: Record<string, string>;
  requestBody?: unknown;
  responseHeaders: Record<string, string>;
  responseBody?: unknown;
}

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch'] as const;
const MAX_BODY_LENGTH = 4000;
const REDACTED_HEADERS = new Set(['authorization', 'cookie', 'set-cookie', 'x-api-key', 'proxy-authorization']);
const REDACTED_KEYS = /password|token|secret|apikey|api_key/i;

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
} as const;

function resolveMode(): LoggerMode {
  const raw = process.env.API_LOGGER?.toLowerCase();
  if (raw === 'off' || raw === 'console' || raw === 'report' || raw === 'all' || raw === 'fail-only') {
    return raw;
  }
  return process.env.LOGGER === 'true' ? 'console' : 'fail-only';
}

function statusIcon(status: number): string {
  if (status >= 500) return '❌';
  return status >= 400 ? '⚠️' : '✅';
}

function statusColor(status: number): string {
  if (status >= 400) return ANSI.red;
  return status >= 300 ? ANSI.yellow : ANSI.green;
}

function redactHeaders(headers: Record<string, string> | undefined): Record<string, string> | undefined {
  if (!headers) return undefined;
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    result[key] = REDACTED_HEADERS.has(key.toLowerCase()) ? '[REDACTED]' : value;
  }
  return result;
}

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => redactValue(item, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    out[key] = REDACTED_KEYS.test(key) ? '[REDACTED]' : redactValue(val, depth + 1);
  }
  return out;
}

function truncate(text: string): string {
  return text.length > MAX_BODY_LENGTH
    ? `${text.slice(0, MAX_BODY_LENGTH)}\n... [truncated ${text.length - MAX_BODY_LENGTH} chars]`
    : text;
}

async function parseResponseBody(response: APIResponse): Promise<unknown> {
  try {
    const contentType = response.headers()['content-type'] ?? '';
    if (contentType.includes('application/json')) {
      return redactValue(await response.json());
    }
    const text = await response.text();
    return text ? truncate(text) : undefined;
  } catch {
    return '[unreadable response body]';
  }
}

function printConsoleEntry(entry: ApiLogEntry): void {
  const color = statusColor(entry.status);
  const header =
    `${statusIcon(entry.status)} ${ANSI.bold}${ANSI.cyan}[${entry.method}]${ANSI.reset} ` +
    `${entry.url} ${color}${ANSI.bold}${entry.status}${ANSI.reset} ${ANSI.dim}(${entry.elapsedMs}ms)${ANSI.reset}`;
  console.log(header);
  if (entry.requestBody !== undefined) {
    console.log(`${ANSI.dim}  req:${ANSI.reset} ${truncate(JSON.stringify(entry.requestBody, null, 2))}`);
  }
  if (entry.responseBody !== undefined) {
    const rendered =
      typeof entry.responseBody === 'string' ? entry.responseBody : JSON.stringify(entry.responseBody, null, 2);
    console.log(`${ANSI.dim}  res:${ANSI.reset} ${truncate(rendered)}`);
  }
}

async function attachReportEntry(testInfo: TestInfo, entry: ApiLogEntry, index: number): Promise<void> {
  const safePath = entry.url.replace(/^https?:\/\/[^/]+/, '');
  await testInfo.attach(`${index + 1}. API ${entry.method} ${safePath} -> ${entry.status} (${entry.elapsedMs}ms)`, {
    body: Buffer.from(`${JSON.stringify(entry, null, 2)}\n`, 'utf8'),
    contentType: 'application/json',
  });
}

function wrapRequest(
  ctx: APIRequestContext,
  mode: LoggerMode,
  testInfo: TestInfo,
  buffer: ApiLogEntry[],
): APIRequestContext {
  if (mode === 'off') return ctx;

  return new Proxy(ctx, {
    get(target, prop: string) {
      if ((HTTP_METHODS as readonly string[]).includes(prop)) {
        return async (url: string, options?: Record<string, unknown>) => {
          const started = Date.now();
          const response = await (
            target as unknown as Record<string, (u: string, o?: unknown) => Promise<APIResponse>>
          )[prop](url, options);

          const method =
            prop === 'fetch' && typeof options?.method === 'string' ? options.method.toUpperCase() : prop.toUpperCase();
          const entry: ApiLogEntry = {
            method,
            url: response.url(),
            status: response.status(),
            elapsedMs: Date.now() - started,
            requestHeaders: redactHeaders(options?.headers as Record<string, string> | undefined),
            requestBody: options?.data !== undefined ? redactValue(options.data) : undefined,
            responseHeaders: redactHeaders(response.headers()) ?? {},
            responseBody: await parseResponseBody(response),
          };

          const index = buffer.push(entry) - 1;
          if (mode === 'console' || mode === 'all') printConsoleEntry(entry);
          if (mode === 'report' || mode === 'all') await attachReportEntry(testInfo, entry, index);

          return response;
        };
      }
      const value = (target as unknown as Record<string, unknown>)[prop];
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
}

export const test = base.extend<{ request: APIRequestContext }>({
  request: async ({ request }, use, testInfo) => {
    const mode = resolveMode();
    const buffer: ApiLogEntry[] = [];
    await use(wrapRequest(request, mode, testInfo, buffer));

    if (mode === 'fail-only' && testInfo.status !== testInfo.expectedStatus) {
      for (const [index, entry] of buffer.entries()) {
        printConsoleEntry(entry);
        await attachReportEntry(testInfo, entry, index);
      }
    }
  },
});

export { expect } from '@playwright/test';
```

## `src/fixtures/api.fixture.ts`

```ts
import { APIRequest } from '@api/requests/api.request';
import { test as base } from '@playwright/test';

type ApiFixtures = {
  apiRequest: APIRequest;
};

export const test = base.extend<ApiFixtures>({
  apiRequest: async ({ request }, use) => {
    await use(new APIRequest(request));
  },
});
```

## `src/fixtures/pages.fixture.ts`

```ts
import { test as base } from '@playwright/test';

type Pages = Record<string, never>;

export const test = base.extend<Pages>({});

export { expect } from '@playwright/test';
```

## `src/fixtures/test.fixture.ts`

```ts
import { test as apiRequests } from '@fixtures/api.fixture';
import { test as apiLogger } from '@fixtures/api.logger.fixture';
import { test as pages } from '@fixtures/pages.fixture';
import { mergeTests } from '@playwright/test';

export const test = mergeTests(apiLogger, apiRequests, pages);
export { expect } from '@playwright/test';
```

## `playwright.config.ts`

```ts
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'unit',
      testDir: './tests/unit',
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: process.env.API_URL },
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'], baseURL: process.env.UI_URL },
    },
    {
      name: 'e2e',
      testDir: './tests/e2e',
      use: { ...devices['Desktop Chrome'], baseURL: process.env.UI_URL },
    },
  ],
});
```

## `.gitignore`

```gitignore
.env
node_modules/
playwright-report/
test-results/
.playwright-mcp/
```

## `.env.example`

```env
UI_URL=
API_URL=
API_LOGGER=fail-only
OPENAPI_SPEC=docs/openapi/YOUR_API_SPEC.openapi.json
```
