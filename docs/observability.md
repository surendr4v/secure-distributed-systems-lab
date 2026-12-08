# Distributed Tracing and Metrics

The reservation service accepts W3C `traceparent` headers and legacy `x-trace-id` headers. If neither contains a valid trace ID, the service generates one.

Every response includes:

- `traceparent: 00-<trace-id>-<span-id>-01`
- `x-trace-id: <trace-id>`

Trace context is stored with `AsyncLocalStorage` for in-process propagation. Downstream HTTP calls should forward both headers to continue a distributed trace.

## Metrics

Prometheus metrics are available at:

`GET /api/metrics`

The service exports process and Node.js runtime metrics plus:

- `http_requests_total{method,route,status}`
- `http_request_duration_seconds{method,route,status}`

The metrics endpoint is public, while application endpoints remain protected by the existing security guards.
