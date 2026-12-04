# Circuit Breaker Feature

The shared resilience package protects downstream calls with a configurable circuit breaker.

## States

- `closed`: operations execute normally and failures are counted.
- `open`: operations fail fast through `CircuitBreakerOpenError`.
- `half_open`: timed probes execute and successful probes close the breaker.

## Configuration

```ts
const breaker = registry.get('ledger', {
  failureThreshold: 5,
  successThreshold: 2,
  resetTimeoutMs: 30_000,
});

await breaker.execute(() => ledgerService.postPayment(payment));
```

## Reservation Service Endpoints

- `GET /api/resilience/circuit-breakers`
- `GET /api/resilience/circuit-breakers/:name`
- `PATCH /api/resilience/circuit-breakers/:name/reset`

These endpoints provide operational visibility and manual recovery for in-process breaker instances.
