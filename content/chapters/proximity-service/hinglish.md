# Proximity Service — Hinglish mein

Yelp par "restaurants near me", Google Maps par "petrol pump 2 km" — ye sab ek hi sawaal hain: *iske nazdeek kya hai?* Proximity service isi ka jawab deti hai: user ki lat/long + radius dekar us radius ke andar saare businesses. Simple lagta hai, par 200 million businesses par ye SQL `BETWEEN` se nikal kar geospatial indexing tak jaata hai — yahi is chapter ka asli khel hai.

## 1. Requirements

- **Functional:** (1) lat/long + radius par nearby search, (2) business owners add/update/delete (real-time nahi chahiye), (3) business ki detail info
- **Non-functional:** low latency, data privacy (**GDPR, CCPA**), high availability (peak hours par)

## 2. Numbers — pehla math

- **100 million DAU**, **200 million businesses**
- Har user **5 searches/day** karta hai
- Search QPS = (100M × 5) ÷ 86,400 ≈ **5,000 QPS**

> 💡 **Yaad rakh:** Interview mein ye 2-line calc bolo — *100M DAU × 5 searches ÷ 86,400 = ~5,000 QPS.* Uske baad seedha bolo: "read-heavy hai, isliye stateless LBS + primary-replica DB."

## 3. API aur architecture

`GET /v1/search/nearby?latitude=&longitude=&radius=` (radius default **5000m**), plus business CRUD: `GET/POST/PUT/DELETE /v1/businesses/{id}`.

Do services:

1. **LBS (Location Based Service)** — sirf location search handle karta hai, **read-heavy, zero writes, stateless** — scale easy.
2. **Business Service** — owner ka CRUD + detail view.
3. **Load balancer** dono par traffic baantta hai; **DB cluster primary-replica** architecture mein (read-heavy ke liye).

Replica lag ki wajah se LBS aur primary ke beech thoda discrepancy ho sakta hai — **chalta hai**, kyunki business info real-time nahi hai. Data model: MySQL (read volume high), do key tables — **business table** + **geospatial index table** (`geohash | business_id` rows).

## 4. Naive approach — kyun kaam nahi karta

Sabse pehla idea: bounding box `WHERE latitude BETWEEN lat±r AND longitude BETWEEN lon±r`. Problem:

- Har row scan karni padti hai (table badi hai)
- DB index ek hi dimension accelerate kar sakta hai — 2D point ko index 1D mein nahi karta

**Better approach:** 2D data ko 1D mein badlo — do families: **Hash** (even grid, geohash) aur **Tree** (quadtree, Google S2, R-tree).

## 5. Geohash — 1 string, poora planet

Geohash planet ko recursively 4 quadrants mein baant-ta hai (prime meridian + equator se shuru), aur har level par lat/lon ke bits alternate hote hain. Result: lat/lon ka ek alphanumeric string, **12 precision levels**.

- **Radius ↔ length mapping table** se precision choose hota hai — lesson ke hisaab se **500 m = geohash length 6**
- Rule: **jitna lamba shared prefix, utna nazdeek** do points
- **Boundary problem:** do jagahin 10 meter par hain par cell ke opposite edges par — shared prefix 0. Solution: **neighbouring cells bhi search karo** (apna cell + 8 neighbours = 9 cells)

> 📊 *Diagram `lesson.md` mein hai — "Geohash", "Boundary Issue" aur "Even Grid" sections dekhna.*

## 6. Quadtree — density ke hisaab se

Quadtree 2D space ko recursively 4 quadrants mein kaat-ta hai — **in-memory**, har LBS server startup par build karta hai. Root ko tab tak todo jab tak node mein **> 100 businesses** na bach jayein.

- Build time: **O(n log n)** — 200M businesses par kuch minutes
- Build ke waqt tree traffic serve nahi karta → release **incrementally** rollout karo (subset of servers)
- Memory: typically **GBs** — ek server par fit
- **k-nearest queries** efficient (jaise "sabse nazdeek petrol pump")
- Update = incremental rebuild (easy par cache invalidation zyada) ya live update (complex, locking chahiye)

## 7. Google S2 — geofencing ka king

Sphere ko **Hilbert curve** par map karke 1D index — curve par nazdeek points 1D space mein bhi nazdeek. Fixed precision ke bajaye **min/max level + max cells** specify kar sakte ho — arbitrary geofence shapes banane mein best (Google Maps isi use karta hai).

## 8. Trade-off — interview ka favourite table

| | Geohash | Quadtree | S2 |
|---|---|---|---|
| Implement | easy, rebuild nahi | mushkil, tree rebuild | sabse mushkil |
| Grid | fixed size | density ke hisaab se adaptive | flexible levels |
| Query | fixed radius | **k-nearest** | geofencing |
| Update | easy | tree dobara banana padta hai | medium |

**Default:** simple radius search → geohash; k-nearest/changing density → quadtree; geofence → S2.

## 9. Scaling aur cache

- **Business table** → shard by **business ID** (even distribution)
- **Geospatial index** → sab kuch ek server par fit hota hai, sharding nahi — **read replicas** se read load
- **Cache keys:** raw coordinates cache key **mat banao** — GPS noisy hai (37.776720 vs 37.776721 = miss) aur user hilta rehta hai. Cache karo: `geohash → business IDs` aur `business_id → details`
- Updates **daily batch** mein process hote hain, multi-region deployment

## 10. Final flow — 6 steps

1. User 500 m search: lat **37.776720**, lon **-122.416730**, radius **500m** → load balancer
2. LB → LBS (stateless) ko forward
3. Radius table se geohash length — **500m → length 6**
4. Neighbouring cells: `[my_geohash, neighbour1..8]` = 9 cells
5. Har cell ke liye **Redis se parallel queries** → business IDs
6. Business info Redis se details → **distance se sort** → ranked results client ko

> ⚠️ **Yaad rakh:** "500m query ka answer" ye 6 steps hi hain — *radius→length, 9 cells, parallel Redis, distance sort.* Ye bol do toh interviewer aage nahi poochega.

## Interview mein kya bolna hai

- Scope: 100M DAU, 200M businesses, 5 searches/day → ~5,000 QPS; read-heavy + stateless LBS
- Naive `BETWEEN` scan kyun fail: 1D index 2D points ko nahi sambhalta → geospatial index chahiye
- Geohash: length 6 ≈ 500 m, shared prefix = proximity, boundary fix = 9-cell neighbour search
- Quadtree: in-memory, >100 per leaf, O(n log n) build (few minutes), k-nearest support; update costly
- S2/Hilbert curve = geofencing + arbitrary shapes
- Scale: business table shard by business ID, geohash index = read replicas; cache keys = geohash, raw coordinates kabhi nahi
- Final answer 6 steps mein bolo: radius → length → 9 cells → parallel Redis → details → distance sort
