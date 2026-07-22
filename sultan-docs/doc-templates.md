# Documentation Templates

## Contents

- README template
- Architecture Decision Record template
- API endpoint reference template
- Operational runbook template
- Staleness protocol

Use these templates as starting structures — fill in from the actual codebase, never from memory. Every command and endpoint must be verified against the real repo before being written.

---

## Template 1: README

```markdown
# [Project Name]

One-paragraph description: what this is, what problem it solves, and who it's for.
No marketing adjectives ("powerful", "seamless") — state facts.

## Requirements

- [Runtime/language] [version]
- [Database/service] [version]
- [Other dependency] [version]

## Install

```bash
git clone [repo-url]
cd [project]
cp .env.example .env      # edit required values
[install command]         # e.g. pip install -r requirements.txt
```

## Run

```bash
[start command]           # e.g. make run, docker-compose up, npm run dev
```

Access: [http://localhost:PORT](http://localhost:PORT)

## Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `SECRET_KEY` | Yes | — | Django secret key |
| `DEBUG` | No | `false` | Enable debug mode |

## Testing

```bash
[test command]            # e.g. pytest, npm test
```

## Deployment

Link to or briefly describe the deployment process. Don't inline a full ops runbook here — link out to it.

## Architecture

Link to `docs/architecture.md` or a diagram. Don't try to explain the full architecture in the README.

## Contributing

Link to `CONTRIBUTING.md` or a brief 2-3 line note.

## License

[License type] — see [LICENSE](LICENSE).
```

**Rules for README**:
- Every command must be tested against the actual repo before being written.
- No `coming soon` sections — omit what doesn't exist yet.
- No exhaustive API reference here — link to a separate API doc.

---

## Template 2: ADR (Architecture Decision Record)

File naming: `docs/adr/NNN-short-title.md` (e.g. `docs/adr/004-use-cursor-pagination.md`)

```markdown
# ADR-NNN: [Decision Title]

**Status**: Proposed | Accepted | Deprecated | Superseded by ADR-XXX
**Date**: YYYY-MM-DD
**Deciders**: [names or roles]

## Context

What is the problem being solved? What constraints exist (technical, organizational, time)?
What alternatives were considered? State facts, not opinions.

## Decision

The chosen approach in one paragraph. What we decided and why — the "why" is the most important part of an ADR. State trade-offs explicitly.

## Consequences

### Positive
- [Concrete benefit 1]
- [Concrete benefit 2]

### Negative / Trade-offs
- [Concrete cost 1]
- [Concrete cost 2]

### Risks / Open Questions
- [Risk or question that wasn't fully resolved at decision time]

## Alternatives Considered

### Option A: [Name]
- **Pros**: ...
- **Cons**: ...
- **Rejected because**: ...

### Option B: [Name]
- **Pros**: ...
- **Cons**: ...
- **Rejected because**: ...
```

---

## Template 3: API Endpoint Reference

For each endpoint in the API reference:

```markdown
## [METHOD] [/path/to/endpoint]

[One-sentence description of what this endpoint does.]

**Auth**: Public | Bearer token (user) | Bearer token (admin role required)

### Request

**Path parameters**:

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | integer | Yes | Resource ID |

**Query parameters**:

| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| `page_size` | integer | No | 20 | Items per page (max 100) |
| `cursor` | string | No | — | Pagination cursor from previous response |

**Request body** (for POST/PUT/PATCH):

```json
{
  "name": "string (required)",
  "status": "active | inactive (required)",
  "metadata": "object (optional)"
}
```

### Response

**200 OK**:
```json
{
  "id": 42,
  "name": "Example",
  "status": "active",
  "created_at": "2026-01-15T09:30:00Z"
}
```

**Error responses**:

| Status | Code | When |
|---|---|---|
| 400 | `validation_error` | Missing required field or invalid value |
| 401 | `authentication_required` | No or invalid token |
| 403 | `permission_denied` | Token valid but insufficient role |
| 404 | `not_found` | Resource ID does not exist |
| 409 | `conflict` | Duplicate resource creation |
| 429 | `rate_limited` | Request rate exceeded |

**Error body** (RFC 9457 Problem Details):
```json
{
  "type": "https://api.example.com/errors/validation_error",
  "title": "Validation Error",
  "status": 400,
  "detail": "The 'name' field is required.",
  "instance": "/api/v1/resources/"
}
```

### Example

```bash
curl -X POST https://api.example.com/v1/resources/ \
  -H "Authorization: Bearer eyJ..." \
  -H "Content-Type: application/json" \
  -d '{"name": "My Resource", "status": "active"}'
```

Response:
```json
{
  "id": 42,
  "name": "My Resource",
  "status": "active",
  "created_at": "2026-07-21T12:00:00Z"
}
```
```

---

## Template 4: Runbook

A runbook is operational documentation — it answers "how do I do X in production?" Use this for recurring operational tasks, not one-off procedures.

```markdown
# Runbook: [Task Name]

**Purpose**: [One sentence — what task this covers.]
**When to use**: [Specific trigger — not "when needed".]
**Owner**: [Team or role]
**Last verified**: YYYY-MM-DD

## Prerequisites

- [ ] Access to [system/tool]
- [ ] [Permission/role] in [environment]

## Steps

1. **[Step name]**

   ```bash
   [exact command]
   ```

   Expected output:
   ```
   [what you should see]
   ```

   If you see `[error message]` instead: [what to do].

2. **[Next step]**
   ...

## Verification

After completing the steps, verify success by:
```bash
[verification command]
```
Expected: [what a successful state looks like]

## Rollback

If something went wrong:
1. [Rollback step 1]
2. [Rollback step 2]

## Escalation

If the runbook fails or the situation is beyond this scope: contact [team/person] via [channel].
```

---

## Doc Staleness Protocol

When you find a doc section that's out of sync with the actual code:
- Do NOT silently update it to match the code without flagging the gap.
- Add at the top of the stale section:
  ```
  > ⚠️ **OUTDATED as of [version/date]**: [brief description of what's wrong]. Updated section below.
  ```
- Then write the corrected section beneath it.
- If you can't verify the correct current state, mark the section `[UNVERIFIED — needs code check]` rather than leaving it silently wrong.
