# Reservation Outbox Operations

The reservation service maintains an in-memory transactional outbox. Lifecycle changes create events with a unique ID and a delivery state:

- `pending`: awaiting delivery
- `sent`: acknowledged by the downstream consumer
- `dead_letter`: delivery attempts exhausted

Failed deliveries use exponential backoff and move to `dead_letter` after the configured attempt limit.

## Operational endpoints

- `GET /api/outbox/events` — list outbox events (`reservations:outbox:read`)
- `GET /api/outbox/stats` — delivery statistics (`reservations:outbox:read`)
- `GET /api/outbox/events/:id` — inspect an event (`reservations:outbox:read`)
- `PATCH /api/outbox/events/:id/retry` — reset an event for retry (`reservations:outbox:manage`)

All outbox endpoints are protected by the existing zero-trust guard and require mesh identity or an authorized JWT role.

## Readiness

`GET /api/ready` reports `not_ready` with HTTP 503 while dead-letter events exist. `GET /api/health` remains a liveness check.
