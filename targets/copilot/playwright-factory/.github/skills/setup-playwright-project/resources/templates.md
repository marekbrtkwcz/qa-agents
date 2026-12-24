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
import { type APIRequestContext, type APIResponse, test as base } from '@playwright/test';

const isLoggerEnabled = process.env.LOGGER === 'true';
const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch'] as const;

function statusIcon(status: number): string {
  if (status >= 500) return '❌';
  return status >= 400 ? '⚠️' : '✅';
}

function wrapRequest(ctx: APIRequestContext): APIRequestContext {
  return new Proxy(ctx, {
    get(target, prop: string) {
      if ((HTTP_METHODS as readonly string[]).includes(prop)) {
        return async (url: string, options?: Record<string, unknown>) => {
          const started = Date.now();
          const response = await (
            target as unknown as Record<string, (u: string, o?: unknown) => Promise<APIResponse>>
          )[prop](url, options);
          if (isLoggerEnabled) {
            const elapsed = Date.now() - started;
            const status = response.status();
            console.log(
              `${statusIcon(status)} [API] ${prop.toUpperCase()} ${response.url()} -> ${status} (${elapsed}ms)`,
            );
          }
          return response;
        };
      }
      const value = (target as unknown as Record<string, unknown>)[prop];
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
}

export const test = base.extend<{ request: APIRequestContext }>({
  request: async ({ request }, use) => {
    await use(wrapRequest(request));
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
LOGGER=true
OPENAPI_SPEC=docs/openapi/YOUR_API_SPEC.openapi.json
```
