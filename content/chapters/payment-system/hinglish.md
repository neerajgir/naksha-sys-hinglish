# Design payment-system — Hinglish mein

## Core idea: ledger = truth

Payment orchestration problem hai: money move karna har step par fail ho sakta hai. **Double-entry ledger** immutable record hai — har transaction ke debits = credits. Balance = ledger ka sum; kabhi directly update nahi karte. Internal consistency ledger se verify hoti hai; external PSP se reconciliation se.

Pay-in (buyer → seller): order → payment service → risk/AML check → executor → PSP (card charge; hum card data store nahi karte — PCI compliance) → wallet credit → ledger entry.
Pay-out (platform → seller bank): due balance → payout order → PSP/bank transfer → status webhook.

Numbers: 1M txns/day ≈ 12 TPS — throughput trivial; correctness sab kuch hai.

## Components

- **Payment service:** receive payment event, orchestrate orders, saga state machine (pending → authorized → captured → settled/failed).
- **Payment executor:** ek order PSP ko bhejta hai; retry with idempotency key (PSP duplicate charge roko).
- **PSP (Stripe-like):** card handling, external. Webhook callbacks async (signature verify must).
- **Ledger:** double-entry, append-only. Account types: user wallet, merchant payable, fees, float.
- **Wallet:** cached balance from ledger (materialized view for reads).

## Failure modes (interview ka heart)

- PSP timeout after charge — status unknown. Solution: idempotent retry SAME PSP idempotency key par; webhook reconcile; periodic status polling.
- Duplicate webhook — dedup by event_id (unique constraint).
- Partial order failure: ek event mein 3 orders, 2 succeed 1 fail — compensate refunds appropriately, ledger entries per order.
- Exactly-once delivery impossible over network: at-least-once + idempotency har hop par = effectively once.

## Reconciliation

Daily job: internal ledger vs PSP settlement file compare. Mismatch queue manual review. Yeh standard practice hai — bina reconciliation money loss detect nahi hota.

## Security

Card data kabhi apne DB mein nahi (tokenized by PSP), webhook signatures, amount integrity (server-side paisa calculation, client amount trust mat karo).

## Interview tips

- Actors pehle: buyer, seller, PSP, schemes (Visa/MC), ledger, wallet
- Double-entry ledger as source of truth
- Idempotency key per payment attempt
- Reconciliation job zaroor mention karo
- Saga/state machine for payment lifecycle
