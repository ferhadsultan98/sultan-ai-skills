# Reference: Software Supply Chain & Dependency Security

## Contents

- Vulnerability reachability verification discipline
- Lockfile integrity & version pinning
- Dependency confusion & registry security
- CI/CD pipeline integrity & GitHub Actions security
- Build provenance & software bill of materials (SBOM)

---

## Vulnerability Reachability Verification Discipline

Finding a CVE identifier in a dependency scanner output is **never** alone evidence of an exploitable vulnerability. A scanner match indicates a dependency gap; proving exploitability requires tracing the complete reachability chain:

```text
1. Resolved Artifact Verification:
   Does the shipped production artifact actually contain the flagged version?
   (Or is it a devDependency, build-time tool, or test runner excluded from production?)
           |
           v
2. Vulnerable Capability Present:
   Does the resolved artifact include the specific vulnerable class, function, or feature?
           |
           v
3. Reachable Invocation:
   Does application code actually import and invoke the vulnerable function directly
   or transitively? (If the vulnerable function is dead code, reachability is negative).
           |
           v
4. Attacker-Controlled Input:
   Can an external attacker supply or influence the parameters passed to that function?
           |
           v
5. Compensating Upstream Controls:
   Does an upstream parser, validation layer, or framework barrier prevent triggering the flaw?
           |
           v
6. Classification Outcome:
   - All 5 steps proven -> VERIFIED VULNERABILITY
   - Code present, but reachability dependent on deployment/input -> EXPOSURE-DEPENDENT
   - Reachability cannot be demonstrated -> HARDENING (label as "reachability unproven")
```

---

## Lockfile Integrity & Version Pinning

1. **Lockfile Presence**:
   - Every production project must commit an exact lockfile (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `poetry.lock`, `Pipfile.lock`, `Cargo.lock`, `go.sum`).
   - Running builds with `npm install` (which may update lockfile) instead of `npm ci` (which strictly enforces lockfile) allows silent dependency drift.
2. **Unpinned Dependency Ranges**:
   - Anti-pattern: Storing dependencies with broad ranges (`"express": "^4.0.0"`, `"requests": "*"`) without a lockfile.
3. **Install Scripts Execution**:
   - Packages executing arbitrary shell code on installation via `preinstall` or `postinstall` hooks in `package.json`.
   - Consider disabling scripts during install (`npm ci --ignore-scripts`) when viable.

---

## Dependency Confusion & Registry Security

1. **Internal Package Namespaces**:
   - If an internal organization package (`@myorg/billing-core` or un-namespaced `billing-core`) is published to a private repository, is the registry configured to prevent pulling an eponymous package from the public registry (npm, PyPI)?
2. **Registry Configuration**:
   - Ensure `.npmrc` or `pip.conf` defines explicit scope routing so internal packages are queried exclusively from the private registry.
3. **Typosquatting**:
   - Verify imported packages against common typos of popular libraries (e.g. `crossenv` vs `cross-env`).

---

## CI/CD Pipeline Integrity & GitHub Actions Security

1. **Unpinned Third-Party Actions**:
   - Anti-pattern: Referencing actions via mutable branch tags:
     `uses: actions/checkout@main` or `uses: thirdparty/action@v1`.
   - Threat: If the maintainer's account is compromised, the tag can be pointed to malicious code.
   - Remediation: Pin to full 40-character commit SHAs with a comment indicating the version:
     `uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4.1.1`
2. **Excessive `GITHUB_TOKEN` Permissions**:
   - Setting default top-level `permissions: write-all` grants unnecessary write access to the repository, releases, and packages.
   - Enforce minimal permissions per job:
     ```yaml
     permissions:
       contents: read
       issues: none
       pull-requests: none
     ```
3. **Remote Code Execution in Build Scripts**:
   - Sourcing remote code and piping it straight into a shell in CI pipelines without cryptographic checksum verification, for example a downloaded install script fed straight to bash.
4. **Secret Handling in Pull Requests**:
   - Workflows triggered by `pull_request_target` checkout untrusted code from fork branches while having access to repository production secrets. This allows secret exfiltration via modified test scripts.

---

## Build Provenance & Software Bill of Materials (SBOM)

1. **SBOM Generation**:
   - High-assurance projects should automatically generate an SBOM (SPDX or CycloneDX format) during the build release pipeline.
2. **Artifact Signing**:
   - Cryptographically sign release artifacts and container images (e.g. using Sigstore Cosign) to ensure integrity between build pipeline and runtime deployment.
