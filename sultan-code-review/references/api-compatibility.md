# API & Contract Compatibility Reference

This reference provides technical rules and verification patterns for detecting breaking changes in public APIs, data models, serialization contracts, and inter-service schemas.

## Defect Proof Requirement
API evolution must protect existing clients, consumers, and stored data.
Do not redesign APIs from scratch (route green-field API design to `sultan-api-design`).
A reportable compatibility defect must demonstrate:
1. **Changed Contract**: Renamed field, altered type, changed nullability, modified status code.
2. **Affected Consumer / Caller**: Existing mobile client, web client, downstream microservice, or persistent database record.
3. **Observable Failure**: 400/500 error, parsing exception, data corruption, or missing payload field.
4. **Migration / Remediation**: Required consumer upgrade sequence or backward-compatibility shim.

---

## 1. Field Mutations & Nullability
- **Removed or Renamed Fields**:
  - Removing or renaming an existing field in a response payload breaks existing mobile apps or external consumers that have not updated.
  - Fix: Retain old field as deprecated alias alongside new field, or introduce explicit API versioning.
- **Tightened Nullability (Non-Null Constraints)**:
  - Changing a field from nullable to non-null in request validation: existing clients omitting the field now receive 400 Bad Request.
  - Changing a field from non-null to nullable in response: clients expecting a value crash with null pointer/dereference exceptions.
- **Changed Default Values**:
  - Changing the default value of an optional parameter alters the runtime behavior for all consumers relying on the previous default.

---

## 2. Enums, Status Codes & Error Envelopes
- **Enum Additions Without Consumer Deserialization Safety**:
  - Adding a new enum variant to a serialized response payload causes older Java/Go/TypeScript consumers to fail deserialization unless fallback/unknown handling is configured.
- **Altered HTTP Status Codes**:
  - Changing a response status code (e.g., from 200 OK with body to 204 No Content, or from 404 to 400) breaks client error handling and status code branching.
- **Error Envelope Structure Changes**:
  - Changing the shape of error responses (e.g., `{ error: "msg" }` to `{ errors: [{ message: "msg" }] }`) breaks centralized API client error interceptors.

---

## 3. Serialization, Timestamps & Query Parameters
- **Timestamp & Date Format Regressions**:
  - Changing timestamp serialization from ISO 8601 UTC string (`"2026-09-09T17:00:00Z"`) to Unix epoch seconds/milliseconds, or vice versa.
  - Emitting naive local datetime strings without timezone offset.
- **Serialization Deserialization Mismatches**:
  - Switching between camelCase and snake_case without serialization attribute shims.
  - Floating point vs string representation for financial amounts or 64-bit IDs.
- **Sensitive Data in URL Query Parameters**:
  - Accepting sensitive tokens, API keys, or passwords in URL query strings (e.g. `GET /auth?token=xyz`).
  - Query parameters are leaked via access logs, proxy logs, browser history, and Referer headers. Flag both client sending and server accepting.

---

## 4. GraphQL Mutations & Schema Evolution
- **Resolver Authorization Parity**:
  - GraphQL mutation resolvers must enforce the exact same tenant scoping, authentication, and ownership checks as REST endpoints.
  - GraphQL resolvers often bypass REST middleware filters, leading to broken access control.
- **Unguarded Batch Mutations**:
  - Mutations that accept an array of items without batch size limits allow a caller to trigger thousands of operations in a single HTTP request, bypassing rate limiting.
- **Public Introspection Exposure**:
  - Introspection should be aligned with the API's exposure model. If private internal mutations or admin tools are exposed in public schema introspection, report the concrete risk.

---

## 5. Database Persisted Shape & Event Schema Changes
- **Breaking Stored Document Schemas**:
  - Changing JSON columns in PostgreSQL or MongoDB collections where existing rows still contain the old structure. Code reading old rows without migration shims crashes.
- **Event Bus / Message Queue Compatibility**:
  - Changing message payload schema on Kafka/RabbitMQ without backward/forward compatibility breaks consumers running older code during rolling deployments.
