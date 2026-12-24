# Playwright Negative Security Test Patterns

Encode authorized access-control and security-hygiene checks into `tests/security/*.security.spec.ts`:

```typescript
import { test, expect } from '@fixtures/test.fixture';
import { HTTP_401_UNAUTHORIZED, HTTP_403_FORBIDDEN } from '@api/consts/http.status.codes.const';
import { API_ENDPOINTS } from '@api/consts/api.endpoints.const';

test.describe('Orders API — Access Control @security', () => {
  test('should reject unauthenticated access with 401', async ({ apiRequest }) => {
    const response = await apiRequest.get(API_ENDPOINTS.orders.byId(1));
    expect(response.status()).toBe(HTTP_401_UNAUTHORIZED);
  });

  test('should prevent IDOR when User B requests User A order', async ({ apiRequest }) => {
    const response = await apiRequest.get(API_ENDPOINTS.orders.byId(1), undefined, {
      Authorization: `Bearer ${process.env.SYNTHETIC_USER_B_TOKEN}`,
    });
    expect(response.status()).toBe(HTTP_403_FORBIDDEN);
  });

  test('should not leak stack traces on malformed input', async ({ apiRequest }) => {
    const response = await apiRequest.post(
      API_ENDPOINTS.orders.base,
      { quantity: 'invalid-type', role: 'admin' },
      { Authorization: `Bearer ${process.env.SYNTHETIC_USER_A_TOKEN}` },
    );
    const body = await response.text();
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
    expect(body).not.toMatch(/at\s+\w+\s+\(.*:\d+:\d+\)|SQLSTATE|SyntaxError/i);
  });
});
```
