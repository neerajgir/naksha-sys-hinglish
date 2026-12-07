# Design digital-wallet — Hinglish mein

## Core idea: atomic balance transfer at 1M TPS

Wallet = balance store + transfer between accounts. 1M TPS target, 99.99% availability, strict correctness (paise gayab nahi hone chahiye). Traditional RDB ~1000 TPS/node → 1000 nodes chahiye. Goal: per-node TPS badhao.

**In-memory sharding:** balances `map<user_id, balance>` Redis/cluster mein. Shard = `hash(account_id) % N`; config (partition count, node addrs) ZooKeeper mein. Wallet service stateless, horizontal scale easy.

Lekin cross-shard transfer atomic nahi hota. Do accounts alag shards par = distributed transaction problem.

## Distributed transactions — 2 options

**Try-Confirm/Cancel (TCC):**
1. Try: from_account debit reservation (balance hold), success?
2. Confirm: to_account credit, reservation commit.
3. Cancel: hold release (timeout/rollback).
Interfaces: `tryDebit/confirmDebit/cancel` har account par. Failure modes: confirm fail (retry must), hanging (try never called but confirm aaya — guard with transaction log), empty rollback (cancel before try).

**Saga:** sequence of local transactions + compensations. `debit A → credit B`; fail ho to compensate `credit A back`. Orchestration (central coordinator state machine) vs choreography (events). Event sourcing se har step durable log mein — replay se pura state rebuild (reproducibility requirement!).

## Event sourcing

State = events ka fold. Balance = sum(debits, credits) in account order. High-performance: in-memory sharded event store, append-only log per account (sequential writes fast). Reliable: replication + consensus (Raft) per shard; cross-shard events linked by tx_id (saga). Replay = full audit + disaster recovery.

## Idempotency

Transaction_id client UUID = idempotency key. Duplicate request → same stored result return; balance dobara move nahi.

## Trade-offs summary

- TCC: strong, but per-service try/confirm/cancel implement karna padta hai.
- Saga + event sourcing: simpler model, eventual consistency within saga; compensation business logic chahiye (e.g., credit fail ho to debit reverse).
- 2PC: blocking, coordinator SPOF — production mein avoid.

## Interview tips

- Numbers: 1M TPS goal, RDB 1000/node baseline, 99.99% availability
- In-memory sharded balances pehle, phir atomicity problem uthao
- TCC vs Saga compare karo, failure modes bolo (hanging try)
- Event sourcing = replay requirement match
- Idempotency key hamesha transaction_id
