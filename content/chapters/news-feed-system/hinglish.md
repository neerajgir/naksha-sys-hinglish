# News Feed System — Hinglish mein

Instagram ka feed, Facebook ka timeline, Twitter ka timeline — sab ka base ek hi cheez: tumhare connections ke latest posts ko **reverse chronological** order mein dikhana. Par 10 million DAU aur 5,000 friends wale users ke saath ye "simple list" banana itna simple nahi — yahin aata hai fan-out ka asli khel.

## 1. Requirements — kya chahiye?

- Platform: web + mobile dono.
- Features: user post publish kare, aur apne friends ke posts uske feed mein dikhein.
- Sorting: **reverse chronological** (newest sabse upar) — simplicity ke liye.
- Scale: **10 million DAU**, ek user ke **5,000 friends** tak, content = text + images + videos.

Ek calculation: agar har user din mein 20 baar feed khole to 10M × 20 = **200M feed reads/day ≈ 2,300 reads/sec**. Dekho, reads writes se hamesha zyada hain — isliye feed system **read-optimized** hona chahiye.

## 2. Do flows — publishing aur retrieval

Poora system do hisson mein baanta hai:

1. **Feed Publishing:** user ne post likha → DB mein save → uske friends ke feeds mein propagate.
2. **News Feed Building:** user ne feed maangi → friends ke posts se reverse chronological list banao.

APIs seedhe hain:

- `POST /v1/me/feed` — params: `content` (post text) + `auth_token`
- `GET /v1/me/feed` — params: `auth_token`

## 3. Publishing ka safar

1. User feed publishing API call karta hai.
2. **Load balancer** traffic ko web servers pe baantta hai.
3. **Web server** `auth_token` verify karta hai + **rate limit** lagata hai (spam rokna).
4. **Post service** post ko database aur cache mein likhta hai.
5. **Fanout service** post ko friends ke feeds mein propagate karta hai (cache mein).
6. **Notification service** friends ko notification bhej deti hai.

## 4. Fan-out on write vs fan-out on read — yahi asli khel

**Fan-out on Write (push):** post likhte hi har friend ke feed cache mein post ID daal do.

- ✅ Retrieval fast — sab precomputed hai, padho aur dikha do
- ❌ Write time bahut mehnga: 5,000 friends wale user ke ek post par **5,000 cache writes**

**Fan-out on Read (pull):** user feed maange tabhi uske friends ke posts merge karo.

- ✅ Inactive users par kharcha nahi — jiske koi followers nahi unpar write nahi hui
- ❌ Retrieval slow — har baar merge karna padta hai

**Hybrid (production wala answer):** normal users ke liye **push**, high-follower users (celebrities) ke liye **pull**. Socho 10M followers wale celebrity ne post likhi — push mode = 10M cache writes ek post par, system hil jayega.

> 💡 **Yaad rakh:** Celebrity problem ka number ke saath bolo — *1 post × 10M followers = 10M writes, isliye hybrid.*

## 5. Fanout service andar se kaise chalta hai

1. **Friend list** ek graph database se fetch karo.
2. **Settings cache se filter** — muted ya filtered friends ko chhod do.
3. Filtered friend list + post ID **message queue** pe daal do.
4. **Fanout workers** queue se data nikal kar feed cache update karte hain.
5. Cache mein sirf **`<post_id, user_id>` pairs** rakhte hain — poore user/post objects nahi, memory aadhi.
6. Har user ki feed list ek **configurable cap** se bandhi hai (say last 1,000 posts) — user waise bhi latest hi padhta hai.

## 6. Feed building (read path)

1. User `GET /v1/me/feed` maangta hai → LB → web server → **news feed service**.
2. Feed service **news feed cache** se post IDs nikalti hai.
3. Poore post details **content cache / database** se hydrate karke response ban jata hai.

> 📊 *Diagrams `lesson.md` mein hain — "Feed Publishing", "News Feed Building" aur "Fanout Service" sections dekhna.*

## 7. Cache ki 5 layers

1. **News Feed Cache** — post IDs (fast retrieval)
2. **Content Cache** — post details (popular posts hot cache mein)
3. **Social Graph Cache** — relationship/friend data
4. **Action Cache** — likes, replies, shares
5. **Counter Cache** — like, reply, follower counts

Har layer ka kaam alag hai — feed IDs aur post content alag rakhoge to hot cache chhota aur efficient banta hai.

> ⚠️ **Yaad rakh:** Feed cache mein sirf `<post_id, user_id>` pairs hote hain, full objects nahi — content cache miss ho to detail DB se aati hai. Ye line memory argument samjha deti hai.

## 8. Scaling aur reliability

- **Database:** horizontal scaling + sharding, high-traffic queries ke liye **read replicas**.
- **Web tier:** stateless — isliye scale-out karna aasan.
- **Consistent hashing** — requests evenly distribute.
- **Message queues** — publishing aur fanout ke beech buffer/decoupling.
- **Monitoring:** QPS, latency aur **cache hit rate** — hit rate gira to cache sizing dekho.

## Interview mein kya bolna hai

- 2 flows: **publishing** (post service + fanout) aur **retrieval** (feed service + cache)
- Fan-out on write = fast read / expensive write; on read = opposite; **hybrid** for celebrities
- Fanout pipeline: graph DB → settings filter → message queue → workers → feed cache with cap
- Cache stores `<post_id, user_id>` pairs, NOT full objects — memory bachti hai
- 5 cache layers: news feed, content, social graph, action, counter
- Scale: sharding + read replicas + stateless web tier + consistent hashing
- Monitor: QPS, latency, cache hit rate
