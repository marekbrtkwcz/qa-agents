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
/** Reads `API_URL` on use, not on import, so unit tests and test listing work without it. */
export function apiUrl(path: string): string {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) throw new Error('API_URL is not set. Add it to .env (see .env.example) or to the environment.');
  return `${baseUrl.replace(/\/+$/, '')}${path}`;
}

export const API_ENDPOINTS = {
  // resource: {
  //   get base(): string {
  //     return apiUrl('/resource');
  //   },
  //   byId: (id: number | string): string => apiUrl(`/resource/${id}`),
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

## `src/utils/redact.ts`

```ts
const REDACTED = '[REDACTED]';
const MAX_DEPTH = 10;

/** Names whose value must never be logged, in any header, JSON field, form field, or query parameter. */
const SECRET_NAME =
  'passw(?:or)?d|pwd|secret|token|api[-_]?key|access[-_]?key|private[-_]?key|authorization|cookie|credential|signature|session[-_]?id|jwt';
const SECRET_KEY = new RegExp(SECRET_NAME, 'i');

const TEXT_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  // https://user:password@host
  [/(\/\/)[^\s/@:]{1,200}:[^\s/@]{1,200}@/g, `$1${REDACTED}@`],
  // "Basic" is also an ordinary word, so it counts only right after a name
  [/(\bBearer\s+|(?<=[:=]\s?["']?)Basic\s+)[\w.~+/=-]+/gi, `$1${REDACTED}`],
  // JSON Web Tokens
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, REDACTED],
  // Short names that are only secret inside a query string, such as an OAuth code
  [/([?&#](?:code|key|sig|auth)=)[^&#\s"'<>]+/gi, `$1${REDACTED}`],
  // name=value, name: value, "name": "value". The length limits keep this fast on long unbroken text.
  [
    new RegExp(
      `([\\w.%[\\]-]{0,40}(?:${SECRET_NAME})[\\w.%[\\]-]{0,40}["']?\\s*[=:]\\s*)("[^"]*"|'[^']*'|[^\\s"'&#;,<>}]+)`,
      'gi',
    ),
    `$1${REDACTED}`,
  ],
];

/** Hide secrets in free text: URLs, form bodies, HTML, and error messages. */
export function redactText(text: string): string {
  return TEXT_RULES.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
}

/** Hide secrets in a request or response body of any type. */
export function redactValue(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return redactString(value, depth);
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return `[binary, ${value.byteLength} bytes]`;
  if (depth >= MAX_DEPTH) return '[nested too deep to log]';
  if (Array.isArray(value)) return value.map((item) => redactValue(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, SECRET_KEY.test(key) ? REDACTED : redactValue(item, depth + 1)]),
  );
}

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name, SECRET_KEY.test(name) ? REDACTED : redactText(value)]),
  );
}

function redactString(text: string, depth: number): unknown {
  if (/^\s*[[{]/.test(text)) {
    try {
      return redactValue(JSON.parse(text), depth + 1);
    } catch {
      // Not JSON after all: treat it as plain text.
    }
  }
  return redactText(text);
}
```

## `tests/unit/redact.spec.ts`

```ts
import { expect, test } from '@playwright/test';
import { redactHeaders, redactText, redactValue } from '@utils/redact';

const SECRET = 's3cr3t-value';

test.describe('redact', () => {
  for (const text of [
    `https://api.test/reset?token=${SECRET}&lang=pl`,
    `https://api.test/callback?state=1&code=${SECRET}#done`,
    `https://api.test/files?X-Amz-Signature=${SECRET}`,
    `https://api.test/login?user%5Bpassword%5D=${SECRET}`,
    `https://admin:${SECRET}@api.test/health`,
    `username=anna&password=${SECRET}`,
    `Authorization: Bearer ${SECRET}`,
    `Authorization: Basic ${SECRET}`,
    `{"broken": true, "access_token": "${SECRET}"`,
    `Invalid api-key: ${SECRET}`,
  ]) {
    test(`should hide the secret in ${text.replace(SECRET, '***')}`, () => {
      expect(redactText(text)).not.toContain(SECRET);
    });
  }

  test('should hide a JSON Web Token without a name', () => {
    expect(redactText('got eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl')).toBe('got [REDACTED]');
  });

  test('should keep everything that is not secret', () => {
    const url = 'https://api.test/books?author=Lem&page=2&sort=title';
    expect(redactText(url)).toBe(url);
    const body = {
      author: 'Lem',
      plan: 'Basic plan',
      code: 'BOOK_NOT_FOUND',
      items: [{ id: 1, price: 12.5 }],
      next: null,
    };
    expect(redactValue(body)).toEqual(body);
  });

  test('should hide secrets in nested, stringified, and very deep JSON', () => {
    let deep: unknown = { password: SECRET };
    for (let level = 0; level < 20; level++) deep = { level, deep };
    const body = { user: { refreshToken: SECRET }, raw: JSON.stringify({ clientSecret: SECRET }), deep };
    expect(JSON.stringify(redactValue(body))).not.toContain(SECRET);
  });

  test('should stay fast on long unbroken text', () => {
    const started = Date.now();
    for (const part of ['a', 'token', 'eyJa', '//a:']) redactText(part.repeat(100_000));
    expect(Date.now() - started).toBeLessThan(5000);
  });

  test('should not log binary content', () => {
    expect(redactValue(Buffer.from(SECRET))).toBe('[binary, 12 bytes]');
  });

  test('should hide secret headers and secrets inside other headers', () => {
    const headers = {
      Authorization: `Bearer ${SECRET}`,
      'X-Auth-Token': SECRET,
      'set-cookie': `sid=${SECRET}`,
      location: `/login?token=${SECRET}`,
      'content-type': 'application/json',
    };
    const result = redactHeaders(headers);
    expect(JSON.stringify(result)).not.toContain(SECRET);
    expect(result['content-type']).toBe('application/json');
  });
});
```

## `src/fixtures/api.logger.fixture.ts`

```ts
import { type APIRequestContext, type APIResponse, test as base, type TestInfo } from '@playwright/test';
import { redactHeaders, redactText, redactValue } from '@utils/redact';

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

function truncate(text: string): string {
  return text.length > MAX_BODY_LENGTH
    ? `${text.slice(0, MAX_BODY_LENGTH)}\n... [truncated ${text.length - MAX_BODY_LENGTH} chars]`
    : text;
}

async function parseResponseBody(response: APIResponse): Promise<unknown> {
  try {
    // Redact before truncating: a secret cut in half would no longer be recognized.
    const body = redactValue(await response.text());
    return typeof body === 'string' ? truncate(body) || undefined : body;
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
            url: redactText(response.url()),
            status: response.status(),
            elapsedMs: Date.now() - started,
            requestHeaders: options?.headers ? redactHeaders(options.headers as Record<string, string>) : undefined,
            requestBody: options?.data !== undefined ? redactValue(options.data) : undefined,
            responseHeaders: redactHeaders(response.headers()),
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
