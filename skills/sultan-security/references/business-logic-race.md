# Reference: Business Logic, Concurrency & State Machine Security

## Contents

- Concurrency & race conditions (TOCTOU)
- Double-spend & balance deduction races
- Inventory & resource reservation
- Idempotency & retry safety
- Webhook security & replay protection
- State machine & workflow step bypass
- Price, quantity & currency tampering

---

## Concurrency & Race Conditions (TOCTOU)

Time-of-Check to Time-of-Use (TOCTOU) flaws occur when a software system verifies a business condition or resource constraint, and subsequently executes a state mutation without isolating the intermediate state.

### Dangerous Anti-Pattern:
```python
# Vulnerable: non-atomic check followed by mutation
account = get_account(user_id)
if account.balance >= amount:
    # Attacker fires 10 parallel requests here
    account.balance -= amount
    account.save()
```

### Verification & Remediation:
1. **Pessimistic Locking**: Use database-level row locks (`SELECT ... FOR UPDATE`) within a transaction:
   ```python
   with transaction.atomic():
       account = Account.objects.select_for_update().get(id=user_id)
       if account.balance >= amount:
           account.balance -= amount
           account.save()
   ```
2. **Atomic Conditional Update**: Execute mutation in a single SQL operation:
   ```sql
   UPDATE accounts
   SET balance = balance - :amount
   WHERE id = :user_id AND balance >= :amount;
   ```
   Check row count affected; if 0 rows modified, reject the transaction.
3. **Distributed Locks**: In distributed setups where resources span multiple data stores, use Redis Redlock or database distributed locks with explicit TTLs.

---

## Double-Spend & Duplicate Redemptions

Occurs in payment processing, promotional vouchers, gift cards, and loyalty point systems:

- **Single-Use Coupons**: Can a single coupon code be submitted simultaneously from multiple concurrent sessions?
- **Redemption Atomicity**: Is the redemption recorded in the same database transaction as the cart discount calculation?
- **Remediation**: Enforce a unique database constraint on `(user_id, coupon_id)` or `(coupon_code, status)` where status transitions from `available` to `redeemed` atomically.

---

## Inventory & Resource Reservation

- **Overbooking / Negative Stock**: Does reserving inventory verify available stock atomically?
- **Hold-Timeout Abuse**: Can an unauthenticated or authenticated user reserve large volumes of stock indefinitely without paying, causing denial of inventory to other customers?
- **Remediation**: Time-bounded reservations with background expiration jobs that return stock atomically using conditional decrement/increment.

---

## Idempotency & Retry Safety

Network retries and duplicate HTTP requests are common in distributed systems. Without proper idempotency, duplicate charges or resource creations occur.

### Review Checklist:
1. **Idempotency Key Enforcement**: Do mutating financial or order endpoints accept an `Idempotency-Key` header?
2. **Atomic Key Reservation**: Is the key inserted into an idempotency table with a `UNIQUE` constraint before processing begins?
3. **Cached Response Integrity**: Does the server return the exact cached response for repeated requests with identical payload?
4. **Payload Tampering**: Does the idempotency check verify that the request payload hash matches the original request associated with that key? (Reusing an existing key with a different payload must return a 422/400 Conflict).

---

## Webhook Security & Replay Protection

External service callbacks (Stripe, PayPal, GitHub, Slack) operate across untrusted network boundaries:

### Review Checklist:
1. **Cryptographic Signature Verification**:
   - Does the webhook handler verify the HMAC signature using a shared secret?
   - Does the verification use constant-time comparison (`crypto.timingSafeEqual` / `hmac.compare_digest`) to prevent timing attacks?
2. **Replay Window & Timestamp**:
   - Does the webhook payload include a timestamp header?
   - Is the timestamp verified against current server time with an acceptable tolerance window (e.g., 5 minutes)?
3. **Message Deduplication**: Are processed webhook event IDs (`event.id`) stored in a database or distributed cache with unique constraints to reject replayed events?
4. **Endpoint Exposure**: Is the webhook endpoint protected from public tampering if the signature header is omitted? (Missing signature must return 400/401 immediately).

---

## State Machine & Workflow Step Bypass

Applications managing complex lifecycles (e-commerce orders, KYC onboarding, loan approvals) must enforce strict state machine transitions:

### Review Checklist:
1. **Out-of-Order Execution**:
   - Can a user call `POST /orders/:id/ship` before `POST /orders/:id/pay`?
   - Can a user skip mandatory KYC verification steps by directly invoking the final submit endpoint?
2. **Invalid State Re-entry**:
   - Can a cancelled or refunded order be re-activated or shipped?
   - Can a closed support ticket be modified to alter original resolution records?
3. **Remediation**: Enforce explicit state validation:
   ```python
   # State machine guard
   if order.status != OrderStatus.PAID:
       raise InvalidStateTransitionError("Order must be in PAID status to ship")
   ```

---

## Price, Quantity & Currency Tampering

1. **Client-Submitted Prices**: Does the backend accept `price`, `discount`, or `total` directly from the client request payload? (All pricing must be computed server-side from canonical database records).
2. **Negative Quantities**: Can an attacker submit a negative quantity (`quantity = -5`) in order items to reduce the total cart price or credit their balance?
3. **Currency Mismatch**: Does an invoice or transfer endpoint verify that the source currency and destination currency match, or can an attacker pay 100 JPY for an item priced at 100 USD?
4. **Rounding Errors**: In fractional division or fee calculation, are roundings truncated in favor of the customer, allowing microscopic balance extraction across millions of iterations?
