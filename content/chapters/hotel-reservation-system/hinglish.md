# Design hotel-reservation-system — Hinglish mein

## Core idea: inventory lock

5000 hotels, 1M rooms. 70% occupied, avg stay 3 days → 240K reservations/day (~3/TPS — writes low). Page views zyada: 3 steps × 10% conversion logic → room detail 100 QPS order.

Classic problem: **double booking.** Two users same room same dates select karein — reservation time overlap check hona chahiye.

## Data model better version

Naive: Room table with (hotel_id, room_id, startDate, endDate, isAvailable) — slow overlap queries. Better: **Reservation interval** model — har date per room ek row `(room_id, date, reserved_count)` with unique key. Booking = date range par atomic increment; check `reserved_count < total_rooms`.

Overlap check efficient: `(room_id, date)` index on each night you stay. Check-in/out dates boundaries carefully (checkout daytime same room pe next guest).

## API

- `GET /hotels/{id}`, `GET /hotels/{id}/rooms/{id}`
- `POST /reservations` (idempotency: reservation_id client-generated UUID)
- `DELETE /reservations/{id}` (cancel)
- Admin CRUDs separate roles.

## Flow safe booking

1. User dates + room select → `POST` with idempotency key.
2. Server transaction: for each night in range: `SELECT ... FOR UPDATE`; agar full hai to fail; warna increment + reserve insert, commit.
3. Overbooking allowed (10%) — count check `reserved < total * 1.1` but track expected no-show. Simple version mein bol do.
4. Payment charge reservation time par (full). Cancel par refund flow.

## Concurrency pitfalls

- Race: two FOR UPDATE same room last room ke liye — first wins, second waits & fails.
- Idempotency retry-safe karta hai; client same reservationID retry kare to same result.
- Long transactions: per-night lock granularity fine (n nights locks).

## Scalability

Sharding by hotel_id. Read heavy (search/detail) cache. Price changes daily — snapshot price on reservation (dont join current price at payment).

## Interview tips

- Numbers: 240K/day, ~3 TPS writes, reads ~100x
- Double booking = main wrinkle; interval-per-night model
- Idempotency key (reservationID) must mention
- Overbooking policy as deliberate tradeoff
- Payment at booking time → refund path mention
