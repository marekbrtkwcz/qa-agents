# Grafana k6 Script Patterns

## 1. Load Test with Tagged Per-Endpoint Thresholds

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const checkoutCompleted = new Counter('checkout_completed');
const checkoutLatency = new Trend('checkout_latency', true);

export const options = {
  scenarios: {
    steady_load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 30 },  // warmup + ramp-up
        { duration: '10m', target: 30 }, // steady state
        { duration: '1m', target: 0 },   // ramp-down
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    'http_req_duration{name:GET /products}': ['p(95)<300', 'p(99)<700'],
    'http_req_duration{name:POST /checkout}': ['p(95)<800', 'p(99)<2000'],
    http_req_failed: ['rate<0.005'],
    checkout_completed: ['count>0'],
  },
};

const BASE_URL = __ENV.BASE_URL ?? 'http://localhost:3000';

export default function () {
  const listRes = http.get(`${BASE_URL}/api/products`, {
    tags: { name: 'GET /products' },
  });
  check(listRes, {
    'products status is 200': (r) => r.status === 200,
  });

  sleep(1.5);

  const checkoutRes = http.post(
    `${BASE_URL}/api/checkout`,
    JSON.stringify({ productId: 1, quantity: 1 }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${__ENV.API_TOKEN ?? ''}`,
      },
      tags: { name: 'POST /checkout' },
    },
  );

  const ok = check(checkoutRes, {
    'checkout status is 201': (r) => r.status === 201,
  });
  if (ok) {
    checkoutCompleted.add(1);
    checkoutLatency.add(checkoutRes.timings.duration);
  }

  sleep(2);
}
```

## 2. Open-Model Arrival Rate (Capacity / Stress)

Use `ramping-arrival-rate` when you want to hold a target **requests per second (RPS)** regardless of server slowdown (avoids coordinated omission):

```javascript
export const options = {
  scenarios: {
    capacity_ramp: {
      executor: 'ramping-arrival-rate',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 300,
      stages: [
        { duration: '2m', target: 50 },
        { duration: '2m', target: 100 },
        { duration: '2m', target: 200 },
      ],
    },
  },
  thresholds: {
    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '30s' }],
    http_req_duration: ['p(95)<1000'],
  },
};
```

## 3. Memory-Efficient Test Data (`SharedArray`)

```javascript
import { SharedArray } from 'k6/data';

const users = new SharedArray('users', () => JSON.parse(open('../data/users.json')));
```
