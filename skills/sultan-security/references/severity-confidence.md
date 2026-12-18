# Reference: Severity, Confidence & Classification Discipline

## Contents

- Four finding classification states
- Internal suppression vs reportable findings
- Severity rating criteria (Impact x Exploitability)
- Confidence rating criteria
- Output formatting standard
- No-findings discipline & scope disclosure

---

## Four Finding Classification States

Every finding emitted in an audit report must be assigned exactly one of these four explicit states:

### 1. `VERIFIED`
- **Definition**: A complete, unblocked exploit path has been confirmed from untrusted input across trust boundaries through a broken or missing control to a sensitive asset or dangerous sink.
- **Requirement**: The attack prerequisites, controlled parameters, flawed code lines, and concrete impact are all evidenced in the reviewed code or configuration.

### 2. `EXPOSURE-DEPENDENT`
- **Definition**: A material security control gap is confirmed in code, but whether it is reachable or exploitable depends on a specific, named deployment, network, or environment condition not verifiable in the current artifact.
- **Requirement**: You must name the exact condition required for exploitation (e.g., *"Reachable only if the reverse proxy forwards the X-Forwarded-Host header without normalization"* or *"Exploitable only if deployed in multi-tenant mode"*).

### 3. `HARDENING`
- **Definition**: A defense-in-depth improvement or security hygiene gap where no active exploit path exists, but adopting standard security controls limits future blast radius.
- **Requirement**: Must be kept completely separate from vulnerabilities. Never present a missing hardening header (e.g. `X-Content-Type-Options`) as a Critical vulnerability.

### 4. `INSUFFICIENT-EVIDENCE`
- **Definition**: A suspicious pattern, dangerous sink, or potential control gap is observed, but the review cannot prove reachability, parameter flow, or impact due to missing architectural files, uninspected caller code, or external black-box components.
- **Requirement**: State precisely what caller, data flow, or deployment configuration must be inspected to prove or disprove exploitability.

---

## Internal Suppression vs Reportable Findings

> **`SAFE`, `NOT VULNERABLE`, and `SUPPRESSED` are internal reasoning states, NOT report finding titles.**

- If an endpoint correctly scopes ownership queries or utilizes parameterized SQL, do **not** emit a finding saying `[NOT VULNERABLE] file.py:42 — Parameterized SQL`. That creates useless report noise.
- Use internal suppression during evaluation to ensure that safe patterns are verified as non-issues.

---

## Severity Rating Criteria (Impact x Exploitability)

Severity measures the severity of harm if the flaw is exploited:

| Severity | Typical Flaws | Prerequisites / Exploitability |
| :--- | :--- | :--- |
| **Critical** | Remote Code Execution (RCE), unauthenticated SQLi, direct cross-tenant data access (IDOR/BOLA), full auth bypass, balance tampering | No privileges required, or standard user account; trivial to exploit reliably |
| **High** | Authenticated privilege escalation (BFLA), blind SSRF to cloud metadata, stored XSS on admin surface, mass assignment on role | Authenticated user role; reliable exploit path with high blast radius |
| **Medium** | CSRF on state-changing non-financial mutations, reflected XSS with strict CSP, DoS via unindexed query, token leakage to trusted CDN | Specific victim interaction or network positioning required; bounded blast radius |
| **Low** | Missing security headers, verbose error messages in staging, unpinned transitive dependency with no reachable call | Requires chained vulnerabilities or non-default local circumstances |

---

## Confidence Rating Criteria

Confidence measures the certainty that the finding is accurate and reproducible based on available code evidence:

- **High Confidence**: The complete source code from entry point to sink is present, dependencies are resolved, and the control gap is unequivocally proven.
- **Medium Confidence**: The entry point and sink are visible, but an upstream middleware, gateway, or library may contain a compensating control that cannot be fully verified from the local file.
- **Low Confidence**: Inferred from pattern matching without full data-flow visibility. (Prefer `INSUFFICIENT-EVIDENCE` over low-confidence findings).

---

## Output Formatting Standard

Every finding must strictly adhere to the following markdown structure:

```text
Severity: <Critical | High | Medium | Low>
Classification: <VERIFIED | EXPOSURE-DEPENDENT | HARDENING | INSUFFICIENT-EVIDENCE>
Confidence: <High | Medium | Low>

Location: <file_path>:<line_number>
Category: <OWASP / Vulnerability Category Name>
CWE / standard mapping: <CWE-XXX or relevant standard, only if accurately matching>

Attack prerequisite: <Required roles, network access, or environment state>
Attack path: <attacker-input -> entry-point -> missing control -> dangerous sink>
Security boundary violated: <Specific invariant: tenant isolation, authentication, etc.>

Evidence: <Exact line of code or configuration from the repository>
Impact: <Concrete harm: data leak, privilege escalation, unauthorized mutation>
Blast radius: <Scope of affected users, tenants, or systems>

Exact fix: <Precise code change, parameterization, or config fix>
Verification: <Exact manual or automated procedure to verify the fix>
Regression test: <Specific automated test recommendation>

Classification rationale: <Why this specific classification was chosen>
```

---

## No-Findings Discipline & Scope Disclosure

Never certify that a system is "secure". A static security review proves the absence of certain verified flaws in the inspected files; it cannot prove the absence of zero-days, runtime misconfigurations, or physical compromise.

When no findings exist in the reviewed scope, output strictly:

```text
No verified Critical or High security vulnerabilities were identified in the reviewed scope.

Reviewed scope:
- <List of specific files, directories, or endpoints inspected>

Excluded / uninspected surface:
- <List of unreviewed components: runtime infrastructure, third-party APIs, database engine configs, etc.>

Runtime and configuration assumptions:
- <Named assumptions: e.g. assumes HTTPS termination at reverse proxy, valid environment variables>
```
