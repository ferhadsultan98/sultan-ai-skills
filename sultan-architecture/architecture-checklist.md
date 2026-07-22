# Architecture Checklist

## Contents

- Decision prerequisites and measurable drivers
- Premature microservices, distributed-monolith, caching, and event-driven failure modes
- Technology selection and C4 view guidance
- Monolith-first default and exception evidence

## Before Any Architectural Change

Ask these questions before proceeding with any architectural change. If you can't answer them, find out before proposing anything:

- [ ] What is the **specific, measured problem** today? (Not "it's slow" — "P95 latency is 1.8s, SLA is 500ms for the checkout endpoint")
- [ ] What is the **smallest change** that fixes this specific problem?
- [ ] What does this decision **prevent** in the future? (What options does it close off?)
- [ ] What is the **rollback plan** if this is wrong?
- [ ] Who else (teams, services, clients) will be **affected** by this change?

---

## Anti-Pattern: Premature Microservices

**Signs**:
- "We should break the monolith into services" with no stated deployment or team-coupling problem
- Microservices proposed before the team has independent ownership/deployment needs or the operational capacity to run additional services
- "Netflix/Amazon do it this way" as the justification (they have 1000x your scale and 100x your team)

**Counter-questions**:
- Which specific deployment is currently blocked by coupling? (If none, microservices won't help)
- Do you have separate teams that need to deploy independently? (If not, the operational overhead outweighs the benefit)
- Can you achieve the same isolation with a monorepo + module boundaries first?

**When microservices ARE appropriate**:
- Different components genuinely need different technology stacks (ML model serving vs. CRUD API)
- Different components need dramatically different scaling profiles (video encoding vs. user auth)
- Multiple teams need independent ownership/deployment and measured coupling cost justifies the operational boundary

---

## Anti-Pattern: Distributed Monolith

**Definition**: A system split into multiple services that must all be deployed together, call each other synchronously for every request, share a database, or where a change to one service requires changes to others. All the complexity of microservices, none of the benefits.

**Signs**:
- Services share a database schema
- Service A cannot function if Service B is down (no circuit breaker, no graceful degradation)
- Deploying any service requires deploying others in a specific order
- Services call each other in long synchronous chains (A → B → C → D → response)

**Fix**: Either merge services that are tightly coupled (simpler, usually correct), or fix the coupling (contract-first APIs, event-driven communication, data duplication for autonomy).

---

## Anti-Pattern: Wrong Layer Caching

**Signs**:
- Application-level cache (Redis) for data that doesn't change often enough to benefit from caching (user profile fetched once per session — not a cache candidate)
- Database query cache instead of fixing the query or index
- CDN cache on authenticated/personalized content (cache-poisoning risk + wrong data served to wrong user)
- Cache without an invalidation strategy ("we'll just set a short TTL")

**Cache hierarchy (fastest to slowest)**:
1. CPU cache / in-process memory: function memoization (valid only for pure functions with small input space)
2. Application memory cache: shared in-process for frequently-read, rarely-written data (hot config, feature flags)
3. Redis/Memcached: shared across instances for session data, frequently-read DB results
4. Database query cache: built-in to some DBs — useful for identical complex queries, useless for parameterized queries
5. CDN: static assets and public, non-personalized content only

**Invalidation strategies** (pick one per cache level, make it explicit):
- **TTL-based**: data expires after N seconds — correct for data where slight staleness is acceptable
- **Event-based**: invalidate on write — correct for data that must be fresh immediately after update
- **Cache-aside**: caller manages populate/invalidate — most flexible but most complex
- **Write-through**: every write updates cache and DB atomically — correct for read-heavy, write-occasionally data

---

## Anti-Pattern: Event-Driven Without Considering Eventual Consistency

**When event-driven IS appropriate**:
- Decoupling producers and consumers (producer doesn't care if consumer is down)
- Fan-out (one event → many consumers)
- Audit log / event sourcing
- Temporal decoupling (consumer processes at its own rate)

**Questions to ask before adding a message queue**:
- Can you tolerate eventual consistency? (User places order → inventory decremented eventually — is "eventually" seconds or minutes acceptable? For what operations?)
- What end-to-end loss/duplicate guarantee is required at the business side effect? Broker-level exactly-once does not automatically cover external databases/APIs; where is idempotency enforced?
- What is the poison-event policy? A DLQ/quarantine is valid only when advancing preserves ordering/atomicity; otherwise which partition/job pauses and how is it repaired?
- What is the schema evolution strategy? (Consumer A at v1, Consumer B at v2 — are they compatible?)

**Do NOT use a message queue when**:
- The user flow requires an immediate authoritative result and no acceptable asynchronous operation/pending-state contract exists
- The operation must be atomic with the DB write (use outbox pattern or a transactional approach, not fire-and-forget)
- Your team isn't ready to operate a queue infrastructure (Kafka has significant operational overhead)

---

## Anti-Pattern: Choosing Technology Before Understanding the Problem

**Common examples**:
- "We should use GraphQL" → For what problem? Multiple clients with different field requirements? If your API has one client, GraphQL adds complexity with no benefit.
- "We should use Kafka" → For what throughput? Kafka is operationally expensive. RabbitMQ or even Postgres LISTEN/NOTIFY may be sufficient.
- "We should use Kubernetes" → Which scheduling, policy, tenancy, portability, or operational requirement does it satisfy, and can the team operate it? Service count alone is not a decision rule.
- "We should use a NoSQL database" → For what data model problem? If your data is relational, PostgreSQL with JSONB handles most "NoSQL" use cases without abandoning ACID guarantees.

**Rule**: Name the specific problem the technology solves. If you can't name it, you don't need the technology.

---

## C4 Model Quick Reference

Use for documenting architecture — not for design docs or ADRs.

### Level 1: System Context
```
[Person: User] --uses--> [Software System: Your App] --uses--> [External System: Stripe]
                                                               --uses--> [External System: SendGrid]
```

### Level 2: Containers (deployable units)
```
[Web App: React SPA] --HTTPS--> [API: FastAPI] ---> [Database: PostgreSQL]
                                              ---> [Cache: Redis]
                                              ---> [Queue: RabbitMQ] ---> [Worker: Celery]
```

### Level 3: Components (internal structure of one container)
Only diagram Level 3 when the internal structure of a single container is the subject of the decision.

### Key rules
- Each box is a separately deployable unit (Container) or a separately runnable process.
- Arrows represent communication protocol and direction.
- Label every arrow with the protocol: HTTPS, gRPC, AMQP, TCP, etc.
- Don't mix levels in one diagram.

---

## Monolith-First Default

Unless there is a specific, stated, measured constraint that a monolith cannot satisfy, start with a well-structured monolith:
- Clear module/domain boundaries within the codebase
- No shared mutable state between modules (modules communicate through explicit interfaces, not shared DB tables)
- Each module owns its data — other modules request it through the module's API, not direct DB queries

This preserves the option to extract services later when coupling actually becomes a deployment problem — and most systems never need to make that extraction.
