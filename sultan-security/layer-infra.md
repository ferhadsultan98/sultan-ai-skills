# Layer: Container / Infrastructure

## Secrets
- Secrets (API keys, DB passwords, private keys) baked into a Docker image layer, committed to the repo, or passed as plain build-args (visible in image history) instead of runtime env/secret manager.
- `.env` files or credential files checked into git (check `.gitignore` actually excludes them, and that they aren't already tracked from before the ignore rule existed).

## Container config
- Container running as root when it doesn't need to (no `USER` directive / no non-root user created).
- Base image unpinned (`:latest`) instead of a pinned digest/version — unpredictable and unauditable.
- Unnecessary capabilities/privileged mode granted to a container that doesn't need host-level access.

## Network
- Services exposed on a public-facing network/port that only need to be reachable internally (DB, cache, admin panel bound to `0.0.0.0` instead of internal-only).
- No network segmentation between tiers (every container on the same flat network can reach every other one) when the compose/orchestration tool supports isolated networks per tier.

## Transport
- Internal service-to-service traffic in plaintext when it carries sensitive data and mTLS/TLS is feasible.
- Public-facing endpoints without TLS, or TLS with a weak/deprecated cipher suite.

## Operational
- No automated dependency/image vulnerability scanning in the build pipeline.
- Secrets rotated never, or on a manual/unclear cadence.
