# Design ad-click-event-aggregation — Hinglish mein

## Core idea: stream aggregate

Ad click events (ad_id, user_id, ip, country, timestamp) realtime aggregate karke — per-minute top-100 + ad ke last Y minutes count. Input: 1B clicks/day, peak QPS 50K. Storage: 0.1KB per event → 100GB/day raw, but aggregation ke baad ~ few GB.

## Flow

1. **Event capture (Kafka):** click events ek append-only log mein.
2. **Streaming aggregator (Flink/Spark Streaming):** tumbling window 1-minute, `COUNT BY (ad_id)`. Windowed aggregation late events — grace period 2 min.
3. **Dedup:** client event_id → Redis/bloom filter (duplicate double-count roko).
4. **Count store (Redis):** per ad, per minute bucket — `INCR adhoc:ad_id:bucket`. TTL 7 din.
5. **Top-K service:** counter sorted set ya periodic snapshot of sorted counters.
6. **Query API:** `GET /ads/{id}/aggregated_count?filter=...` aur `GET /ads/popular_ads?n=100&window=60s`.

## Key decisions

- **Stream vs micro-batch:** few minutes latency OK for billing → micro-batch 10s windows acceptable, simpler.
- **Late events:** watermark + grace period; late beyond grace → side output to audit.
- **Exactness:** money impact hai. Dedup + exactly-once consumer (idempotent incr) must. Overlapping window double-count miss karo: per event bucket computed from event ts, not processing ts.
- **Filtering:** multiple dimensions (country, ip hash) but combinatorial explosion — sirf important dimensions ke liye pre-aggregate; baaki post-filter count store se.
- **Scalability:** Kafka partitions by ad_id hash; aggregator parallel per partition. Hot ads skew — salting.

## Fault tolerance

Checkpointing (RocksDB) every window; recovery rollback counts to last checkpoint. Reconciliation job: daily raw recount vs aggregated compare, mismatch alert. Idempotency key per event for safe replay.

## Interview tips

- Numbers: 1B/day, 50K peak QPS, 100GB/day raw
- Deduplication first class requirement — money involved
- Window semantics clearly bolo: tumbling 1m, grace period late events ke liye
- Billing accuracy > latency; a few minutes acceptable
- Hot ad skew salting se handle
