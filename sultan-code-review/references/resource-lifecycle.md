# Resource & Lifecycle Reference

This reference provides technical rules and verification patterns for detecting resource leaks, improper disposal, subscription hanging, and component lifecycle errors.

## Defect Proof Requirement
A resource lifecycle defect requires proving an unclosed resource, leaked handle, or dangling subscription across an execution or unmount boundary.
Do NOT flag:
- Lightweight React re-renders that have no observable behavioral flaw (route pure render optimization to `sultan-performance`).
- Connections or pools managed automatically by framework dependency injection or garbage collection.

---

## 1. Streams, Files & Connections
- **Unclosed File Descriptors & Streams**:
  - Opening a file descriptor, read/write stream, or subprocess without ensuring closure in a `finally`, `defer`, or scoped context manager (`with open(...)`, `using`).
  - If an error is thrown between opening and closing, the descriptor remains open, exhausting OS limits under load.
- **Connection Pool Exhaustion**:
  - Acquiring a database client from a pool (e.g., `pool.connect()`) and omitting `client.release()` in the error path.
  - Streaming HTTP response bodies without consuming or destroying the stream, leaving underlying sockets in `CLOSE_WAIT`.

---

## 2. Timers, Subscriptions & Event Listeners
- **Dangling Intervals & Timers**:
  - Creating `setInterval` or recurring `setTimeout` in long-running processes or client components without retaining the timer ID and clearing it on cleanup/teardown.
  - Timer callbacks retain closures over surrounding objects, preventing garbage collection and causing memory leaks.
- **Unsubscribed Event Listeners & EventEmitters**:
  - Adding event listeners to global targets (`window`, `document`, event bus, process signals) without removing them when the producer or consumer is disposed.
  - Leads to duplicate event handling when components are remounted.

---

## 3. Cancellation & Abort Signals
- **Missing AbortSignal Forwarding**:
  - Instantiating `AbortController` but failing to pass `controller.signal` to downstream fetch calls, timeouts, or child tasks.
  - Calling `controller.abort()` has no effect on running requests, resulting in orphaned background operations.

---

## 4. Frontend & React Lifecycle Mechanics
- **React `useEffect` Cleanup Omission**:
  - Subscribing to external stores, WebSocket connections, or DOM listeners inside `useEffect` without returning a cleanup function.
  - On component unmount or dependency change, the old subscription stays active alongside the new one.
- **Component Unmount Race Condition**:
  - Starting an asynchronous operation inside a component, and calling `setState` after the component has unmounted.
  - Fix: Check mount status or abort the promise via `AbortController` in the cleanup function.
- **Hook Dependency Array Rules**:
  - Flag missing hook dependencies ONLY when it causes a concrete bug (stale closure reading outdated state/prop, or infinite re-render loop).
  - Do NOT flag deliberate omission of stable refs, dispatched setters, or intentional mount-only hooks (`[]`) when behavior is proven safe.

---

## 5. Cache Invalidation & Expiration
- **Unbounded In-Memory Caching**:
  - Storing items in a module-level `Map` or `Object` with keys derived from user input without an LRU eviction policy or size cap.
  - Unbounded cache grows indefinitely, eventually causing Out-Of-Memory (OOM) crashes.
- **Missing Cache Invalidation on Mutation**:
  - Updating an entity in the primary database but omitting cache eviction or invalidation in Redis/Memcached.
  - Subsequent reads serve stale data indefinitely until TTL expires.
