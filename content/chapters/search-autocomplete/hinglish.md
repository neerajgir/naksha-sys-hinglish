# Search Autocomplete — Hinglish mein

Google search box mein "tw" type karte hi "twitter", "twitch", "twice"... 5 suggestions. Ye **autocomplete / typeahead / incremental search** hai: user ke type karte hi top-k popular suggestions, **< 100 ms** mein. Scale: **10 million DAU**, peak **48,000 QPS**, aur query data roz **0.4 GB** badhta hai. Is chapter ke baad trie + frequency pipeline ka poora game samajh aa jayega.

## 1. Requirements — kya chahiye?

- Real-time suggestions — jitna type karo, utne results.
- **Top 5 results**, query ki **popularity (frequency)** ke hisaab se sorted.
- Sirf **lowercase English characters** handle karo.
- Response **< 100 ms**, scalable, high availability (failure par bhi downtime nahi).
- Data growth: **0.4 GB/day** naye query data ka.

## 2. Do services ka khel

1. **Data Gathering Service:** user queries collect karke unki frequency analyse karta hai (raw logs se).
2. **Query Service:** user input par frequency table se **trie** ke zariye top-k suggestions deta hai.

Ek service likhne wali, ek padhne wali — dono alag scale hoti hain.

## 3. Frequency table — kis query ko kitni baar

Analytics logs se har query ka count milta hai: "twitter" → 90,000, "twitch" → 80,000, "twice" → 30,000. Yahi table trie build karne ka raw material hai. Popularity ka yahi source hai — suggestions kisi bhi random dictionary se nahi, logon ki asli searches se bante hain.

## 4. Trie — asli data structure

Trie (prefix tree) mein har node ek character hai, aur node par **frequency** store hoti hai. Top-k nikalne ke **3 steps**:

1. **Prefix find** karo — "tw" type kiya to 't' → 'w' wale node tak jao.
2. Prefix node se **subtree traverse** karo — saare valid words collect karo.
3. **Sort** karo frequency se, **top 5** lo.

Example: "tw" → `two (100k), twitter (90k), twitch (80k), twice (30k), tweet (20k)`.

Trie kyun: **compact storage** (common prefix sirf ek baar), aur subtree traversal top-k ke liye natural hai. Har node par frequency hona hi iska power hai.

## 5. Trie kab banta hai? (real-time nahi)

Har query par trie update karna **impossible** hai — users **billions queries per day** type karte hain. Plus top suggestions itni jaldi badalte nahi. Isliye batch pipeline:

1. **Analytics logs** — raw queries, **append-only** aur non-indexed (likhna sasta).
2. **Aggregators** — logs ko frequency table mein badalte hain. Twitter jaise real-time product chhote interval mein; baaki ke liye **weekly** kaafi.
3. **Workers** — asynchronous naya trie build karke persistent storage mein daalte hain.
4. **Storage options:**
   - **Trie Cache** — distributed in-memory cache, fast reads ke liye.
   - **Trie DB:** (a) **document store (MongoDB)** — weekly trie ka snapshot serialize karke, (b) **KV store** — har prefix = ek key, uska node data = value.

> 💡 **Yaad rakh:** *"Real-time update kyun nahi?"* — *billions queries/day + suggestions weekly hi change hote hain — batch rebuild kaafi hai, realtime over-engineering.*

## 6. Optimizations — < 100 ms kaise

1. **Node par top-k cache:** har node par us subtree ke top 5 **precomputed** — read path par sort hi nahi karna padta.
2. **Prefix length limit (50):** log lamba type nahi karte — 50 ke baad search space hi band.
3. **AJAX:** lightweight asynchronous requests — page reload nahi.
4. **Browser caching:** frequently searched terms browser mein hi cache.

## 7. Delete / harmful suggestions

Ek **filter layer** hate speech wagarah unwanted suggestions ko rokti hai — alag-alag filter rules flexible lagte hain. Unwanted suggestions DB se **asynchronously physically delete** hoti hain — serving path block nahi hoti.

## 8. Scalability — sharding

Trie nodes ko **prefix ranges** mein baanto: `a-m`, `n-z`. Uneven load (kuch letters bahut heavy) ho to aur chhota karo: `aa-ag`, `ah-an`. **Shard map manager** request ko sahi server par route karta hai.

> ⚠️ **Yaad rakh:** Sharding key = **prefix**, kyunki autocomplete ka poora access pattern prefix se shuru hota hai — ye line interview mein zaroor bolo.

## 9. Advanced features

- **Multi-language:** Unicode support + country-specific tries alag-alag regions ke liye.
- **Trending queries:** real-time events — recent queries ko zyada weight do ya trie nodes dynamically update karo.

> ⚠️ **Yaad rakh:** Weekly rebuild trending events miss kar deta hai — isliye trending ke liye node-level dynamic update ya recency weighting chahiye. Ye nuksan yaad rakho.

## Interview mein kya bolna hai

- 2 services: **data gathering** (logs → aggregators → weekly trie rebuild) + **query service** (trie top-k)
- Trie: prefix node → subtree traverse → sort → top 5; **frequency node par stored**
- Real-time update nahi — billions/day queries, batch rebuild kaafi; storage = trie cache + MongoDB snapshot / KV (prefix → node)
- < 100 ms: node par top-k cache, prefix cap 50, AJAX, browser cache
- Delete: filter layer + async physical delete
- Sharding by prefix range (`a-m`, `n-z`, phir `aa-ag`) + shard map manager
- Scale numbers: 10M DAU, 48k peak QPS, 0.4 GB/day growth
