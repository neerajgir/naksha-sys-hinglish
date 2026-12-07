# Design Google Maps — Hinglish mein

Google Maps ko tum roz chalate ho: "Kitna time lagega?" Google 1 billion users, 99% world coverage, aur har din 25 million real-time location updates handle karta hai. Interview mein ye chapter tumhe sikhata hai ki **geo data (lat/long), tiles, routing graph aur ETA** — ye sab ek saath kaise kaam karte hain.

## 1. Scope — kya banana hai

Interviewer se clarify karo: 1 billion DAU, features = **location update, navigation + ETA, map rendering**. Road data TBs mein ready mila hai, traffic ko consider karna hai, travel modes (foot/bike/car) chahiye, lekin multi-stop aur business/photos skip.

Non-functional: **accuracy** (galat direction=death), **smooth rendering** (flicker nahi), aur **kam data + kam battery** (mobile par).

## 2. Map basics — 4 concepts jo har answer ka base hain

- **Positioning:** duniya ek sphere hai, har point **latitude** (north/south) + **longitude** (east/west) se define hota hai.
- **Map projection:** 3D globe ko 2D plane par laana. Har projection kuch distort karta hai. Google **Web Mercator** (modified) use karta hai.
- **Geocoding:** address → lat/long. Ulta = **reverse geocoding** (lat/long → address, jaise "aap yahan ho").
- **Geohashing:** kisi area ko ek string (letters+digits) mein encode karna. Duniya ko recursively 4 quadrants mein divide karta hai. Same prefix = same bada area — **proximity search ka trick**.

> 💡 **Yaad rakh:** Geohash ka pehla character hi "bada region" batata hai, jitne zyada characters, utna chhota area. Prefix matching se nearby queries sasti ho jati hain.

## 3. Map rendering — tiles wala mosaic

Poori duniya ek image nahi hai — **256×256 tiles** mein banti hai. Client sirf apne viewport ke tiles download karta hai aur mosaic ki tarah jodta hai. Zoom badhta hai to tiles ka count 4x badhta hai — isliye har zoom level ke apne tiles hote hain.

Bade headcounts: saari tiles ~**70 PB**. Client ke paas store karna impossible — isliye **on-demand fetch**, CDN se.

**Tiles static rakhो, dynamic mat banao.** Geohash se tile URL client khud compute kar sakta hai (jaise `https://tile/{z}/{x}/{y}.png`) — phir CDN (`point of presence`) se nearest edge se serve karo. Dynamic generation server par load aur caching dono kharab karta hai.

> ⚠️ **Yaad rakh:** "Client-side tile URL calculation commit karna" long-term risk hai — purane app versions ko update karwana mushkil. Alternative: ek chhota API jo tile URLs de.

## 4. Routing — graph, tiles, A*

Road network ko **graph** banao: intersections = nodes, roads = edges (weight = travel time).

Poori duniya ka graph memory mein nahi load hoga. Solution: **routing tiles** — chhote-chhote graph pieces jo ek doosre ko reference karte hain. Algorithm sirf source/destination ke beech wale tiles load karta hai.

Bade route ke liye **hierarchical tiles**: chhote detail tiles (local roads) + bade coarse tiles (highways). A* jaisa modified algorithm upar ke level se travel karke neeche detail mein utarta hai. Yehi **shortest-path service** hai.

**A\* kyun, Dijkstra kyun nahi?** A* mein destination ki taraf heuristic lagti hai, to search space bahut kam hota hai. ETA ke liye ML model traffic data se time predict karta hai.

## 5. Location service — write-heavy ka scene

User apna GPS location har `t` seconds mein bhejta hai. 1B users × location updates = **huge write load** (peak ~1M QPS).

Optimizations:
- **Client-side batching:** har update ke bajaye multiple (lat, lng, timestamp) tuples ek request mein bhejo.
- **Write-optimized DB:** **Cassandra** (partition key = user_id, clustering key = timestamp).
- **Availability > consistency:** location data jaldi stale hota hai, isliye availability important.
- **Kafka:** updates ka stream banake traffic analysis, ETA improvement, road-closure detection mein daalo.

## 6. Geocoding DB

lat/long ↔ place mapping: **Redis** — frequent reads, infrequent writes (fast read speed).

## 7. Adaptive ETA aur rerouting

User navigation start kare to uske route ke **tiles** database mein store karo (`user_1: r1, r2, r3...`). Kisi tile par accident ho jaye to **sirf unhi users** ko reroute karo jinke path mein wo tile hai.

Storage bachane ke liye origin tile se multiple resolution levels store karo (`super(r1)`, `super(super(r1))`) — last tile check karke hi impact pata chal jayega.

**Delivery:** WebSocket best hai (bidirectional, low compute); mobile push fail (payload limit + web apps nahi), long-polling se mehnga, SSE one-way.

## 8. Estimates jo interview mein bolne hain

- Storage: map tiles ~70 PB (compression ke saath).
- Location QPS: 1B DAU × 35 min/week → ~5B minutes/day → batch karke **200K QPS, peak 1M QPS**.

## Interview mein kya bolna hai

- Scope: location update, navigation+ETA, rendering — teen features
- Tiles static + CDN par, client ke viewport ke hisaab se fetch
- Routing tiles + hierarchical graph + A* (Dijkstra nahi)
- Location writes: Cassandra + batching + Kafka stream
- Geocoding: Redis key-value (lat/long ↔ place)
- Rerouting: impacted users ko tile mapping se dhoondo, WebSocket se push karo
- Estimates: 70PB storage, ~200K QPS (1M peak)
