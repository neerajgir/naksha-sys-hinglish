# Design a Real-time Gaming Leaderboard — Hinglish mein

"Top 10 players kaun hain?" — simple sawaal, par 25 million users par ye sawaal har second poocha jaata hai. Is chapter ka core: **sorted set (skip list)**. Ek data structure jo poora leaderboard O(log N) mein badal deta hai. Interview mein agar tum ye ek cheez achhe se bata do — Redis sorted set + skip list — to aadha chapter jeet gaye.

## 1. Scope — clarify karo

- Score = match jeetne par 1 point.
- **Saare players** leaderboard mein.
- **Har mahine naya tournament** = naya leaderboard.
- **Top 10** dikhana + ek specific user ki **rank**.
- **25M MAU**, 5M DAU; average 10 matches/day/player.
- Same score = same rank.
- **Real-time** (batched history nahi chalega).

**Bonus:** user ke 4 upar 4 neeche wale players dikhana.

## 2. Back-of-the-envelope

- 50M DAU ÷ 86,400 ≈ **50 users/sec** average, uneven distribution ke wajah se peak **250 users/sec**.
- Har user 10 matches/day → **500 QPS** score updates, peak **2,500 QPS**.
- Top 10 fetch: user din mein ek baar khole → **~50 QPS**.

Ye scale ek single Redis server par aaram se fit hai.

## 3. API design

```
POST /v1/scores          { user_id, points }   → sirf game server call kare
GET  /v1/scores                                → top 10
GET  /v1/scores/{user_id}                      → us user ka score + rank
```

> ⚠️ **Yaad rakh:** Client ko seedha score update karne mat do — man-in-the-middle proxy se koi bhi apna score 1 lakh kar dega. Game server hi validate karke leaderboard service ko call kare.

## 4. High-level architecture

- Client → **Game service** (win valid hai?)
- Game service → **Leaderboard service** → score update
- Player → **Leaderboard service** → top 10 / apni rank

Game service aur leaderboard ke beech **message queue** optional hai — tab useful jab doosri services bhi game results chahein. Requirement nahi, to skip.

## 5. Relational DB — the seedha tareeka (aur uski limit)

```sql
INSERT INTO leaderboard (user_id, score) VALUES ('mary1934', 1);
UPDATE leaderboard SET score = score + 1 WHERE user_id = 'mary1934';
SELECT (@rownum := @rownum + 1) AS rank, user_id, score
FROM leaderboard ORDER BY score DESC LIMIT 10;
```

Yahan problem: top 10 ke liye `ORDER BY` poore table ka sort karta hai. User ki rank nikaalna to aur bhi mehnga — self-join/count query. Scale par ye toot jata hai.

## 6. Redis sorted set — asli jawab

**Sorted set** = set + sort key. Andar se do cheezein:
- **Hash map** — `user_id → score`
- **Skip list** — scores ko sorted order mein rakhta hai, fast search ke liye

**Skip list kya hai?** Ek sorted linked list par multi-level indexes. Base list mein 64 nodes ko 62 steps lagte hain; skip list se 11 steps mein mil jata hai (expected). Isliye add/search **O(log N)**.

Redis commands jo chahiye:
- `ZADD key score member` — insert ya update
- `ZINCRBY key amount member` — score badhao (na ho to 0 se shuru)
- `ZREVRANGE key start stop [WITHSCORES]` — range, score-desc
- `ZREVRANK key member` — position nikaalo

Real examples:
```
ZINCRBY leaderboard_feb_2021 1 'mary1934'
ZREVRANGE leaderboard_feb_2021 0 9 WITHSCORES    # top 10
ZREVRANK leaderboard_feb_2021 'user5'             # user ki rank
ZREVRANGE leaderboard_feb_2021 355 363            # user ke 4 upar-neeche
```

**Storage:** 25M users × ~26 bytes ≈ **650MB** (skip list overhead 2x → ~1.3GB). Ek Redis cluster mein aasaani se fit.

> 💡 **Yaad rakh:** Relational mein rank nikaalne ka cost O(N) sort hai; sorted set mein O(log N). Interview mein "yehi kaaran hai ki leaderboard Redis pe banate hain" — ek line enough.

## 7. Supporting tables aur reliability

- **MySQL** mein do tables: user details (username, display name) aur score history (`user wons` events).
- Score history se Redis crash par leaderboard **reconstruct** kar sakte hain.
- **Redis replica** + **persistence (RDB/AOF)** — crash mein data na jaye.
- Top 10 ke user details **cache** karo — sabse zyada padhe jaate hain.

## 8. Deep dive: Redis sharding (jab 500M DAU ho)

5M DAU par single node theek. 500M DAU par ~65GB aur 250K QPS — shard karna padega.

**Range partitioning (preferred):** score ranges par shard karo — `[0-100], [101-200] … [900-1000]`. User→shard mapping app mein (MySQL/cache).
- Top 10: sirf sabse uche score wale shard se poocho — easy!
- User rank: uske shard ke andar rank + saare higher shards ke counts jodo (count O(1) `INFO keyspace` se).

**Hash partitioning (Redis Cluster):** keys hash se baanti jaati hain.
- Top 10: **har shard** se top 10 laake merge karo (scatter-gather).
- Rank nikaalna mushkil.
- Partitions badhne par latency badhti hai.

Isliye is problem ke liye **fixed range partitions** zyada achhe hain.

> ⚠️ **Yaad rakh:** Write-heavy Redis nodes ke liye memory **2x** allocate karo (snapshots ke liye). Aur `redis-benchmark` se actual numbers nikaalo, guess mat karo.

## 9. Alternative: NoSQL (DynamoDB)

Heavy writes + score se sort — DynamoDB/Cassandra/MongoDB fit hain.
- **Partition key** month, **sort key** score rakh do.
- Problem: current month ka partition **hotspot** ban jata hai.
- Fix: **write sharding** — `user_id % num_partitions` se partition number append karo.
- Trade-off: partitions badhao → writes scale, par reads ke liye zyada partitions scan karne padte hain.
- Rank nikaalna mushkil → **percentile** dikhao (cron job se score distribution se calculate karo).

## 10. Wrap-up — bonus points

- **Tie-breaker:** same score ho to last-played time se sort karo.
- **Recovery:** Redis outage par MySQL event history se script chala ke leaderboard rebuild karo.
- **Percentile**: "aap top 5% mein ho" — DynamoDB approach mein achha compromise.

## Interview mein kya bolna hai

- Requirements: top 10, per-user rank, real-time, 25M MAU, 2.5K peak QPS
- API pehle: POST score (server-only), GET top 10, GET rank
- Redis sorted set + skip list ka internals (hash map + multi-level list)
- Commands: ZINCRBY, ZREVRANGE, ZREVRANK
- Storage 650MB, persistence + replica, MySQL se recovery
- Sharding: range partitioning preferred, hash ka scatter-gather cost
- NoSQL alternative + write sharding + percentile
