# Reference: Threat Modeling & Trust Boundary Analysis

## Contents

- Objective & core invariant
- System component & asset discovery
- Actor & capability profiling
- Trust boundaries & entry point mapping
- End-to-end data/control flow tracing
- Proof discipline before classification

---

## Objective & Core Invariant

Do not review code as an isolated list of pattern matches. Every security review must begin by modeling the system's assets, trust boundaries, entry points, and adversarial capabilities.

A dangerous function or API call (`exec()`, `eval()`, `query()`, `innerHTML`, `subprocess.run()`) is **never** a vulnerability in isolation. It only becomes a finding when an attacker-controlled or untrusted source can traverse a trust boundary, bypass validation or authorization controls, and reach that dangerous sink with material impact.

---

## System Component & Asset Discovery

Identify the assets and operational surfaces before reviewing lines of code:

1. **Crown Jewel Assets**:
   - Customer credentials, session tokens, private keys, tenant data, financial transactions, PII, intellectual property, admin functions.
2. **Execution Components**:
   - Web / API gateways, application servers, asynchronous workers, queue consumers, scheduled jobs, database engines, caches, object stores.
3. **Data Stores**:
   - SQL / NoSQL databases, in-memory caches (Redis/Memcached), message brokers (Kafka/RabbitMQ), cloud storage buckets.
4. **Third-Party & Integration Points**:
   - Payment processors, SMS/email gateways, external webhooks, OAuth identity providers, AI/LLM model endpoints.

---

## Actor & Capability Profiling

Classify who can interact with the system and their baseline permissions:

| Actor Tier | Description | Typical Capabilities |
| :--- | :--- | :--- |
| **Anonymous Attacker** | Unauthenticated external user | Reach public endpoints, probe DNS/ports, manipulate client-side code, inject headers |
| **Authenticated Tenant/User** | Valid standard account | Access own resources, submit authorized transactions, attempt horizontal access |
| **Privileged / Admin Actor** | Elevated internal role | Perform configuration, user management, audit review |
| **Compromised Dependency / Supply Chain** | Malicious third-party library | Execute in runtime context, tamper with build artifacts |
| **External Untrusted Content** | Third-party web page, email, webhook payload | Indirect prompt injection, SSRF response, webhook spoofing |

---

## Trust Boundaries & Entry Point Mapping

A **Trust Boundary** is any transition where data crosses from a less-trusted environment to a more-trusted environment. Explicitly locate:

- **Network Boundary**: Public internet -> reverse proxy / DMZ -> internal microservice network.
- **Authentication Boundary**: Unauthenticated HTTP request -> session / JWT middleware -> authenticated user context.
- **Authorization Boundary**: Authenticated user -> tenant / object-level permission check -> data access layer.
- **Client/Server Boundary**: Mobile app / browser JS -> API payload -> server parser.
- **Application/Database Boundary**: Application business logic -> SQL/ORM query engine.
- **Application/OS Boundary**: Process runtime -> filesystem, environment variables, subshell.
- **AI/Model Boundary**: Untrusted user prompt / retrieved web content -> LLM context -> tool call execution.
- **Worker/Queue Boundary**: Public API publisher -> message queue payload -> background worker processor.

---

## End-to-End Data/Control Flow Tracing

Every candidate vulnerability must be traced across the complete chain:

```text
[Attacker Input / Untrusted Trigger]
             |
             v
   [Parsing & Normalization]
             |
             v
 [Authentication & Identity Binding]
             |
             v
 [Authorization & Tenant Scope Check]
             |
             v
  [Business Invariant & Validation]
             |
             v
   [Dangerous Sink / State Transition]
             |
             v
     [Demonstrated Blast Radius]
```

If any enforced upstream invariant or framework control breaks this chain, the issue is **not** an exploitable vulnerability.

---

## Proof Discipline Before Classification

Before assigning any severity or reporting a finding, answer four required questions:

1. **Where does the untrusted data enter?** (Exact parameter, header, queue message, or file).
2. **What boundary control is missing or flawed?** (Bypassed decorator, missing tenant filter, improper sanitization).
3. **What specific sink or asset is compromised?** (Database record, shell execution, cross-tenant leak, unauthorized mutation).
4. **What is the concrete impact?** (Data exfiltration, privilege escalation, balance tampering, service denial).

If you cannot answer all four with code or configuration evidence, classify as `INSUFFICIENT-EVIDENCE` or suppress as safe.
