# Observability Checklist

## Contents

- Structured logging, levels, privacy, and redaction
- RED/USE metrics, naming, dimensions, and cardinality
- Distributed tracing, context propagation, and sampling
- Alert quality, SLO alignment, and correlation

## Logging

### Structure
- [ ] Log format is JSON/structured — not free-form string concatenation.
- [ ] Every log line has: `timestamp` (ISO 8601 UTC), `level`, `message`, `service` name.
- [ ] Request-scoped logs include `request_id`/`trace_id` and stable route/operation. Include a pseudonymous user/tenant identifier only when the operational question requires it and policy permits it; never make raw identity a default field.
- [ ] Log library matches the project's existing choice — don't introduce a second logger.

### Log Levels (use correctly — wrong level = missed alerts or alert fatigue)
| Level | When to use | Example |
|---|---|---|
| DEBUG | Dev/staging only — never enabled in production by default | Function entry/exit, variable values |
| INFO | Normal flow — things that happened as expected | Request received, job started, payment processed |
| WARN | Degraded but not broken — system is handling it but shouldn't be | Fallback to cache, retry #2 of 3, deprecated API called |
| ERROR | Requires investigation — something failed that shouldn't | Unhandled exception, external service timeout, DB write failed |
| FATAL/CRITICAL | System cannot continue — imminent shutdown | Config missing, DB unreachable on startup |

### Security / Privacy
- [ ] No auth tokens, API keys, passwords, or secrets in log values.
- [ ] PII (email, phone, address, SSN) is either omitted or masked: `user_email: "j***@example.com"`.
- [ ] Query parameters containing sensitive data are not logged at INFO level.
- [ ] Log sampling is configured for DEBUG/TRACE levels — full debug logging in production is a data leak risk and a storage cost.

---

## Metrics

### RED Method (for every service that handles requests)
- **Rate** — requests per second. Alert when significantly below normal (service stopped taking traffic).
- **Errors** — error rate %. Derive alert conditions from the SLO/error budget; fixed values such as `>1% for 5 minutes` are examples, not defaults.
- **Duration** — latency distribution: p50, p95, p99. Alert on p95 or p99 (p50 hides tail latency problems).

### USE Method (for resources relevant to the operational question: CPU, memory, DB connections, queue depth)
- **Utilization** — % of time the resource is busy.
- **Saturation** — how much work is queued/waiting (queue depth, thread pool exhaustion).
- **Errors** — resource-level errors (disk I/O errors, network errors).

### Metric Naming Convention
- Format: `{service}_{domain}_{action}_{unit}` (e.g., `payment_api_requests_total`, `order_processing_duration_seconds`)
- Counters: suffix `_total`
- Histograms/summaries: suffix `_seconds`, `_bytes`, `_items`
- Gauges: current value, no suffix pattern needed
- Labels/tags: low cardinality only — never use user_id or request_id as a label (high cardinality destroys Prometheus/time-series DB performance)

### What NOT to Metric
- [ ] User-ID-level metrics (use traces or logs instead)
- [ ] Metrics you won't alert on or dashboard — maintenance cost with no value
- [ ] Duplicate metrics already captured by the HTTP framework (most web frameworks auto-expose request count/duration)

---

## Distributed Tracing

### Span Naming
- HTTP: `HTTP {METHOD} {route_pattern}` (not the actual URL with IDs — that's high cardinality)
- DB: `db.query {table}` or the ORM operation name
- Queue: `queue.publish {topic}` / `queue.consume {topic}`
- External service: `{service_name}.{operation}`

### Context Propagation
- [ ] Trace context is propagated across all service calls (HTTP headers: `traceparent`, `tracestate` per W3C Trace Context standard, or `X-B3-*` for Zipkin).
- [ ] Async operations propagate causal context. Continue a trace when one parent is meaningful; use span links when batch/fan-in work has multiple producers or long-lived queue delay.

### Sampling Strategy

- Size the sampling budget from event volume, span size, collector/backend capacity, retention, and cost; requests/second alone is insufficient.
- Use head sampling for predictable cost and tail/adaptive sampling when rare errors or high latency must be retained.
- Prefer retaining errors and SLO-relevant slow requests, but never promise 100% capture unless the complete pipeline is provisioned and tested for it. Sampling and collector drops must be observable.
- Record the effective sampling probability so trace-derived analysis is not misrepresented as exact rate data.

---

## Alerting Quality

### Alert Conditions
- [ ] Alert fires on **symptoms** (user-visible impact), not causes (CPU, memory).
  - ✅ "P95 latency > 800ms for 5 minutes" (user is impacted)
  - ❌ "CPU > 80% for 2 minutes" (may not impact users; fires constantly during batch jobs)
- [ ] Alert has a clear severity: Page (wake someone up now) vs. Ticket (fix during business hours).
- [ ] Threshold is validated: would this alert have fired in the last 30 days when there was no incident? If yes, it's too sensitive.

### Alert Fatigue Prevention
- [ ] Review normal-operation page rate and actionability against the team's on-call policy. There is no universal once-per-week cutoff; repeated non-actionable pages require threshold, routing, or signal redesign.
- [ ] Alert includes: what fired, current value, threshold, and a link to the runbook.
- [ ] Runbook link is valid and up-to-date.

### SLO / SLA Alignment
- [ ] Alerts are derived from SLOs (e.g., "99.9% of requests succeed") — not ad-hoc thresholds.
- [ ] Use multi-window burn-rate/error-budget policy agreed for the service. A fixed `50% remaining` threshold is not a universal severity rule.

---

## Correlation ID Pattern (Critical for Debugging Production)

Every inbound request should receive a unique `request_id` / `correlation_id`:

```python
# Middleware example (Django/FastAPI)
import uuid

def correlation_id_middleware(request, get_response):
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    request.correlation_id = request_id
    
    with logger.contextvars(request_id=request_id):
        response = get_response(request)
    
    response["X-Request-ID"] = request_id
    return response
```

- Accept a caller `X-Request-ID` only after validating length/character set and applying the trust policy; otherwise generate a new internal ID and optionally retain a sanitized external correlation field.
- Generate one if not provided.
- Attach to every log line in this request's scope.
- Return in the response header so callers can correlate.
