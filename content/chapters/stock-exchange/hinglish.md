# Design stock-exchange — Hinglish mein

## Core idea: matching engine

Exchange ka kaam: buyers/sellers ko fair price par match karna. Sirf stocks, sirf limit orders (place/cancel), normal hours. Scale claim: ~100 symbols, 1B orders/day → 43K QPS avg, peak 215K. 99.99% availability; p99 latency ms-level customer experience decide karti hai.

## Order book + matching

Per symbol order book: **price levels** — bids (buyers) aur asks (sellers). Har price level par FIFO queue (time priority). Match rule: best bid ≥ best ask → trade at maker price (resting order ki price). Partial fills allowed; remainder book mein rehta hai.

Data structure classic answer: **price-time priority** — `Map<price, Queue<order>>` + ordered price indexes (skip list / tree). Hot path optimized: per-symbol single-threaded engine (determinism + no locks).

## Event sourcing (determinism)

Har order event append-only log mein (sequence number). Engine state = events ka fold. Replay deterministically same book rebuild karta hai — audit + recovery ek hi mechanism. Networking fail ho to standby replica replay karke catch up; leader failover sequence gap detect karke resume.

## Risk + funds pre-checks

- Order place se pehle: account funds check (buy ke liye cash hold; sell ke liye shares hold). Pending orders ke funds withheld rahe.
- Compliance limits: e.g., user max 1M AAPL/day.
- KYC account management; DDoS protection public edge par.

## Market data

L1 = best bid/ask; L2 = depth levels; L3 = per-order queue (full book). Publisher optimized: delta updates (sirf changed levels) multicast — bandwidth bache, fairness: colocated clients same packets same time par.

**Colocation:** exchange ke paas servers rakho — light-time advantage. Zaroori fairness consideration: sab ko samaan network path.

## Interview tips

- Numbers: 43K avg QPS, 215K peak, p99 latency target
- Price-time priority data structure bolo — Map + FIFO queue per level
- Deterministic event log = audit/recovery/fairness teeno
- Funds hold pre-trade (warna naked orders)
- Market data delta + multicast, colocation
