# Layer: Dependencies / Supply Chain

## Dependency integrity
- Dependency installed from an unpinned version range (`^1.2.0` resolving to whatever's newest) instead of a locked exact version in the lockfile.
- Package sourced from an untrusted/unofficial registry or mirror instead of the official one.

## Known vulnerabilities
- A dependency version in the lockfile with a known CVE relevant to how it's actually used (a CVE in an unused code path of the dependency is lower priority than one in a path the app actually calls).

## Build/CI integrity
- CI/build script that curls and executes remote code without a checksum/signature check.
- CI pipeline with write access to production secrets that isn't restricted to protected branches/reviewed workflows.

## SBOM / provenance
- No software bill of materials or dependency inventory at all for a project with meaningful third-party exposure — flag as a gap if the user is asking about supply-chain posture specifically, not by default on every review.
