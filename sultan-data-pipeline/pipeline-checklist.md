# Data Pipeline Checklist

## Contents

- Delivery semantics and idempotent-consumer patterns
- Kafka offsets, partitioning, lag, and crash boundaries
- Schema evolution and compatibility
- Quarantine/DLQ policy, replay, and data-quality checks
- Batch and streaming completion gates

## Delivery Semantics — Implementation Patterns

### At-Least-Once with Idempotent Consumer (recommended default)

The consumer must be safe to call multiple times with the same message — the second call produces the same result as the first.

**Idempotency patterns**:

#### 1. Idempotency Key in the Database
```python
# Store a unique message ID and skip if already processed
def process_message(message_id: str, payload: dict):
    with db.transaction():
        if ProcessedMessage.objects.filter(message_id=message_id).exists():
            logger.info(f"Skipping duplicate message: {message_id}")
            return
        
        # Process the payload
        result = do_work(payload)
        
        # Mark as processed atomically with the work
        ProcessedMessage.objects.create(
            message_id=message_id,
            processed_at=timezone.now()
        )
        return result
```

#### 2. Upsert Instead of Insert
```sql
-- Instead of INSERT (fails on duplicate):
INSERT INTO orders (id, status, updated_at) VALUES (:id, :status, :now)

-- Use INSERT ... ON CONFLICT (safe to run multiple times):
INSERT INTO orders (id, status, updated_at) VALUES (:id, :status, :now)
ON CONFLICT (id) DO UPDATE SET
    status = EXCLUDED.status,
    updated_at = EXCLUDED.updated_at
WHERE orders.updated_at <= EXCLUDED.updated_at; -- only update if newer
```

#### 3. Conditional Update (optimistic locking)
```python
# Only process if this version is newer than what we have
updated = Order.objects.filter(
    id=order_id,
    version__lt=new_version  # only update if our version is older
).update(
    status=new_status,
    version=new_version
)
if not updated:
    logger.info(f"Skipping stale message for order {order_id}")
```

---

## Kafka-Specific

### Consumer Group Configuration
- Disable `enable.auto.commit` for consumers that couple offset advancement to side effects, unless the framework provides an equivalent transactional/checkpoint guarantee. Time-based auto-commit can advance past work that has not durably completed.
- `auto.offset.reset=earliest` for new consumer groups on critical topics — ensures no messages are missed when a consumer is first deployed.
- `max.poll.interval.ms` must be > your slowest message processing time. If a poll takes longer than this, Kafka considers the consumer dead and triggers a rebalance.

### Offset Management (manual commit)
```python
while True:
    messages = consumer.poll(timeout_ms=1000)
    for topic_partition, records in messages.items():
        for record in records:
            try:
                process_message(record.key, record.value)
            except NonRetryableError as e:
                # Advance only if quarantine is durable and skipping this record
                # does not violate the partition's ordering/atomicity contract.
                quarantine(record, error=e)
            # Commit only the highest contiguous durably handled offset.
            consumer.commit({topic_partition: OffsetAndMetadata(record.offset + 1)})
```

### Partition Key Design
- Partition key determines which partition a message goes to.
- Kafka stores records in order within a partition, but the consumer can still reorder effects through concurrent/asynchronous processing. Preserve per-key order explicitly when business state depends on it.
- If ordering matters (e.g., user events must be in order): use `user_id` as partition key.
- If ordering doesn't matter and maximum throughput is needed: use a random key or null.
- **High-cardinality keys are fine** for partition keys (unlike metric labels) — Kafka partitions are designed for this.

### Consumer Lag Monitoring
```bash
# Check consumer group lag (Kafka CLI)
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group my-consumer-group --describe

# Alert if LAG column > threshold for > N minutes
```

---

## Schema Evolution

### Avro with Schema Registry (recommended for production pipelines)
```python
from confluent_kafka.avro import AvroProducer, AvroConsumer
from confluent_kafka import avro

schema_str = """
{
  "type": "record",
  "name": "OrderEvent",
  "namespace": "com.example",
  "fields": [
    {"name": "order_id", "type": "string"},
    {"name": "status", "type": "string"},
    {"name": "amount", "type": "double"},
    {"name": "metadata", "type": ["null", "string"], "default": null}
  ]
}
"""
# Under backward/full compatibility, add a new field with a compatible default
# Removing a field: first make it optional with a default, deploy, then remove in next version
# A type change is usually breaking under full compatibility; add/version a new field instead
```

### Compatibility Rules
| Change | Backward compatible | Forward compatible | Allowed |
|---|---|---|---|
| Add optional field with default | ✅ | ✅ | Yes |
| Add required field without default | ❌ | ❌ | Breaking; use a new version or staged optional field |
| Remove field | ✅ | ❌ | Only with full compat check |
| Rename field | ❌ | ❌ | Breaking; add new + alias/version |
| Change field type | ❌ | ❌ | Breaking unless the schema system proves compatibility |

---

## Quarantine / Dead Letter Queue (when compatible with guarantees)

Use a DLQ only when advancing past the failed record does not violate required ordering, atomicity, or reconciliation. Otherwise pause the affected partition/job, alert an owner, and resume after repair. A DLQ is a failure-handling mechanism, not successful processing.

### DLQ Message Envelope
Every DLQ message must include the original message plus failure context:

```json
{
  "original_message": { "...": "original payload" },
  "original_topic": "orders",
  "original_partition": 3,
  "original_offset": 14729,
  "failure_reason": "JSONDecodeError: Expecting property name enclosed in double quotes",
  "failure_at": "2026-07-21T12:00:00Z",
  "retry_count": 3,
  "consumer_group": "order-processor-v2"
}
```

### DLQ Retry Strategy
- **Don't retry infinite times** in the DLQ — distinguish transient errors (network, DB unavailable) from permanent errors (schema mismatch, business rule violation).
- Transient: retry with exponential backoff (1s, 2s, 4s, 8s... up to max_retries).
- Permanent: if the chosen guarantee permits advancing, quarantine durably without futile retries; otherwise pause the affected partition/job for repair.
- After manual fix (code deploy, data correction): replay DLQ messages via a separate replay script — not by reprocessing from the DLQ consumer automatically.

---

## Data Quality Checks

### Freshness Check
```python
# Alert if the latest event is older than the SLA
def check_freshness(topic: str, max_age_seconds: int) -> bool:
    latest_event_time = get_latest_event_timestamp(topic)
    age = (datetime.utcnow() - latest_event_time).total_seconds()
    if age > max_age_seconds:
        alert(f"Topic {topic} is stale: last event {age:.0f}s ago (SLA: {max_age_seconds}s)")
        return False
    return True
```

### Null Rate Check
```python
# Run on each batch load — fail if null rate exceeds threshold
def check_null_rate(df, column: str, max_null_rate: float):
    null_rate = df[column].isna().sum() / len(df)
    if null_rate > max_null_rate:
        raise DataQualityError(
            f"Column {column}: null rate {null_rate:.1%} exceeds threshold {max_null_rate:.1%}"
        )
```

### Row Count Anomaly Detection
```python
# Illustrative only: derive bounds from the contract/SLA and measured seasonality.
def check_row_count(today_count: int, seven_day_avg: float, min_ratio: float, max_ratio: float):
    ratio = today_count / seven_day_avg
    if ratio < min_ratio or ratio > max_ratio:
        alert(f"Row count anomaly: {today_count} rows (7-day avg: {seven_day_avg:.0f}, ratio: {ratio:.2f})")
```

### Referential Integrity Check
```sql
-- Before loading: check that all foreign key values exist in target
SELECT COUNT(*) as orphans
FROM staging.order_events oe
LEFT JOIN production.orders o ON oe.order_id = o.id
WHERE o.id IS NULL;
-- If orphans > 0: fail the load, investigate source
```

---

## Batch Pipeline Checklist

- [ ] **Idempotent**: running the pipeline twice for the same date produces the same result (upsert, not insert)
- [ ] **Incremental by default**: process only new/changed records, not the full dataset, unless full-refresh is explicitly required
- [ ] **Partition by load date**: store data with a `loaded_at` or `partition_date` column for easy reprocessing
- [ ] **Row count check**: before and after load, compare with expected range
- [ ] **Null rate check**: for all non-nullable business-critical columns
- [ ] **Freshness check**: source data age is within the SLA before starting the pipeline
- [ ] **Failure notification**: pipeline failures page someone, not just log to a file
- [ ] **Dry-run mode**: pipeline can be run with `--dry-run` to validate without loading

## Streaming Pipeline Checklist

- [ ] **Consumer lag alert**: lag growing unboundedly = consumer is falling behind production rate
- [ ] **Failure isolation selected**: DLQ/quarantine or partition halt preserves the ordering/atomicity contract; records are never silently dropped
- [ ] **Failure alert**: quarantine/paused-partition condition has an owner and SLA-derived alert window
- [ ] **Offset/checkpoint discipline**: advancement occurs only after contiguous durable handling
- [ ] **Idempotent consumer**: duplicate messages produce the same result
- [ ] **Schema registry**: Avro or Protobuf with compatibility checks enforced
- [ ] **Graceful shutdown**: consumer commits offsets before shutting down (SIGTERM handler)
- [ ] **Partition rebalance handling**: `on_revoke` callback commits current offsets before rebalance
