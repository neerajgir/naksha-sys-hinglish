# Design Nearby Friends — Hinglish mein

"Tumhare 5 mile ke andar kaun-kaun hai?" — WhatsApp/Facebook ka woh feature. Proximity service se farq: yahan **location har 30 second mein badalti hai**, aur updates **real-time** friends tak pahunchne chahiye. Isliye ye chapter tumhe **WebSocket + pub/sub + geohash** ka poora combo sikhata hai.

## 1. Scope — numbers pehle

- "Nearby" = **5 miles** (configurable), straight-line distance.
- **1B users**, 10% feature use karte hain → **100M daily**, concurrent **10% = 10M**.
- Location refresh har **30s**; har user average **400 friends**, unme ~10% online.
- Page mein **20 nearby friends**.
- **Location update QPS = 10M / 30 ≈ 334K/sec**.

Non-functional: **low latency** (update turant dikhe), **reliability** (kabhi update drop ho jaye to chalega, system up rahe), **eventual consistency** (few seconds purana data acceptable).

## 2. Peer-to-peer kyun nahi?

Seedha phone-to-phone bhejna flaky mobile connection aur battery ke saath impossible hai. Isliye **backend ko fan-out karne do**: har user apni location backend ko bheje, backend friends ke active users dhoonde, threshold ke andar walon ko forward kare.

## 3. High-level design

- **Load balancer** — REST + WebSocket traffic baanto
- **REST API servers** — friends manage, profile, etc. (normal request/response)
- **WebSocket servers** — stateful, persistent connection; location updates forward karte hain; client init par nearby friends ka data seed karte hain
- **Redis location cache** — har active user ki latest location, **TTL** ke saath (TTL expire = user inactive, data hat gaya)
- **User database** — user + friendship data (SQL/NoSQL dono chalega)
- **Location history DB** — Cassandra (write-heavy), analytics/ML ke liye
- **Redis pub/sub** — lightweight message bus, **per-user channel**

**Redis pub/sub kyun?** Har WebSocket server un users ke channels subscribe karta hai jo usse connected hain. User X location update kare → X ke channel par publish → jo bhi server X ke friends handle kar raha hai, woh update receive karega aur sahi clients ko bhej dega.

## 4. Periodic location update ka flow

1. Phone → LB → us client ka **WebSocket** server
2. Server location ko **history DB** mein save kare
3. Server **location cache** update kare (aur apni memory mein bhi rakhе — distance calc ke liye)
4. Server user ke channel par **publish** kare
5. Pub/sub subscribers (friends wale servers) update receive karein
6. Har server calculate kare — kaunse friends **5 mile** ke andar hain — unhe push kare

> 💡 **Yaad rakh:** Ek user = ~40 updates forward (400 friends ka 10% online). Ye fan-out multiplier hai — 334K updates/sec × 40 ≈ **14M pushes/sec**. Interviewer ke liye yeh number sabse important hai.

## 5. WebSocket API

- `periodic location update` — client → server location
- `client receives location update` — server → client friend ki location + timestamp
- `init` — client apni location bheje, server nearby friends ka data bheje
- `subscribe friend` — friend online aaya to client usse track kare
- `unsubscribe friend` — friend offline gaya to client band kare

Baki cheezein (friends list, profile) HTTP REST se.

## 6. Data model

- **Location cache:** `user_id → {lat, lng, timestamp}` (Redis, TTL ke saath)
- **Location history:** `(user_id, lat, lng, timestamp)` Cassandra mein — write-heavy pattern

## 7. Scaling — component by component

- **API servers:** autoscaling group se easy.
- **WebSocket servers:** scale out easy, par server band karte waqt usse **"draining"** mark karo — naye connections us par na jayein, phir politely purane connections close karo. Warna users ka sudden disconnect.
- **Client init:** connect par friends list → unke channels subscribe → cache se locations → client ko bhej.
- **User DB:** `user_id` par shard; friends/user service alag team manage kar sakti hai.
- **Location cache:** Redis nodes se shard karo; TTL memory par natural cap lagata hai, par write load handle karna hai.
- **Redis pub/sub:** channels empty hone par memory nahi lete — isliye **saare users ke channels pre-allocate** karo (200GB ≈ 2 Redis servers × 100GB). Par push rate 14M/sec ke liye **~140 Redis servers** chahiye (100K push/sec/server).

**Distributed pub/sub cluster:** service discovery (ZooKeeper/etcd) mein likho kaunsa channel kaunsi node par hai. WebSocket servers ye mapping in-memory cache karein. **Consistent hashing** use karo taaki node add/remove par minimal channels move hon. Scaling operats low-traffic hours mein karo, aur over-provision bhi rakho.

> ⚠️ **Yaad rakh:** Redis pub/sub fire-and-forget hai — subscriber offline hua to message gayab. Ye problem mein acceptable hai (eventual consistency), par payment jaise kas mein nahi chalega — wahan Kafka chahiye.

## 8. Friends add/remove aur whales

- Friend add/remove par affected user ka WebSocket server friend ke channel par subscribe/unsubscribe kare (client callback se signal).
- **Whale users** (5000 friends, Facebook ka cap): cap lagao, aur bade users ke liye servers ka load capacity dekho.

## 9. Bonus feature: "random nearby person"

Interviewer pooch sakta hai — map par koi random banda dikhana. Solution: **geohash-based pub/sub channels**. Jo bhi us geohash mein hai, us channel par subscribe kare; location update usi geohash channel par publish ho. Border par kuch doors kar geohash bhi subscribe karo (kya pata koi border ke paar ho).

**Alternative to Redis pub/sub:** Erlang — millions of light processes, WebSocket + pub/sub dono ek hi distributed app mein. Trade-off: niche language, hire karna mushkil.

## Interview mein kya bolna hai

- Numbers: 334K updates/sec → ~14M fan-out pushes/sec
- Backend as fan-out, WebSocket for real-time, REST for the rest
- Redis: location cache (TTL) + per-user pub/sub channels
- History: Cassandra
- Scaling: WS draining, sharded cache, distributed pub/sub + consistent hashing + ZooKeeper
- Random person: geohash channels
- Erlang alternative (trade-off ke saath)
