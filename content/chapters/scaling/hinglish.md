# Scale from Zero to Millions of Users — Hinglish mein

Ek app 0 se 10 lakh users tak kaise pahunchti hai? Answer: raat-o-raat koi magic nahi — bas sahi waqt par sahi brick lagana. Is chapter mein wahi 8 bricks hain jo har bade product (Facebook, Netflix, Netflix, WhatsApp) ne ek-ek karke lagaye. Interview mein ye chapter tumhara vocabulary builder hai: load balancer, replica, cache, CDN, sharding — sab ke naam yahin se aate hain.

## 1. Sab kuch ek server par (day 0)

Shuruaat mein sab ek hi box par: web app + database + cache + sab kuch. Ek domain (`api.mysite.com`), DNS se IP milta hai, browser HTTP request bhejta hai, server HTML/JSON lautata hai.

Client do tarah ke hote hain — **web app** (browser mein HTML/JS, server par Python/Java logic) aur **mobile app** (HTTP + JSON se baat karta hai). Par dono ke liye backend same rehta hai.

Ye setup 100–1000 users tak perfect hai. Isse pehle optimize karna time waste hai.

> 💡 **Yaad rakh:** "Premature optimization" system design ka pehla paap hai. Interview mein bhi pehle simple shuru karo, phir scale badhte hi agle brick bolo.

## 2. Database alag server par (web tier se alag)

Traffic badhi to pehla kaam: database ko apne alag server par daalo. Ab web server aur database independently scale hote hain — matlab app par traffic aaye to app servers badhao, data badhe to DB badhao. Ek doosre ka boz nahi banna padta.

**SQL vs NoSQL — kab kya?**
- **SQL (MySQL, PostgreSQL):** structured tables, relations, joins, transactions. Banking, orders — jahan consistency sabse important.
- **NoSQL:** unstructured ya super-low-latency data. 4 type hote hain: key-value, graph, column, document.

NoSQL tab socho jab: **super-low latency** chahiye, data **unstructured** hai, sirf JSON/XML serialize-deserialize karna hai, ya **massive** data store karna hai.

> ⚠️ **Yaad rakh:** Interview mein "NoSQL use karo kyunki scale karta hai" mat bolo — ye half-truth hai. Bolo: *"Data relational hai aur transactions chahiye, isliye SQL — reads scale karne ke liye replica laga denge."*

## 3. Vertical vs horizontal scaling

- **Vertical (scale up):** usi machine mein CPU/RAM badhao. Simple, par hardware ki limit hai aur single point of failure — machine gayi to sab gaya.
- **Horizontal (scale out):** aur machines jodo. Badi-scale systems ka default answer.

Horizontal karne ki shart: web app **stateless** ho — user ka session server ki memory mein na rakho, warna request dusre server par gai to user logout ho jayega. Session ko shared store (Redis) mein ya signed cookie mein rakho.

## 4. Load balancer — traffic ka traffic police

Load balancer (LB) incoming requests ko multiple app servers par baant deta hai. Do fayde:

1. **Redundancy:** server 1 down hua, saara traffic server 2 par chala jayega — user ko kuch pata nahi.
2. **Scalability:** traffic badhi to bas ek aur server add kar do, LB khud usme requests bhejna shuru kar dega.

Saath mein ek **public IP** LB ka hota hai, servers private hote hain — security acchi, aur servers ke beech direct traffic nahi.

> 💡 **Yaad rakh:** LB ke baad "sessions kahan store karoge?" — ye interviewer ka classic twist hai. Answer: Redis/shared store, warna stateless nahi rahoge.

## 5. Database replication — reads ko baant do

Zyada apps mein **reads >> writes** hoti hain (90%+ traffic read). Isliye master–slave model:

- **Master** sirf **writes** (insert/update/delete) leta hai.
- **Slaves (replicas)** **reads** serve karte hain — parallel, fast, aur load bhi kam.

**Failures:**
- Slave down hua → reads master ya dusrе healthy slave par chali jayengi.
- Master down hua → ek slave ko promote karke naya master bana do. Par ho sakta hai chosen slave thoda **behind** ho (replication lag) — data recovery scripts chalti hain.

**Replication lag** (replica ki data thodi purani ho sakti hai): isse inconsistent read ho sakti hai. Isliye "read your own writes" jaise case mein critical reads master se karo.

## 6. Cache — database ka bodyguard

Cache ek **in-memory** layer hai jo frequently-read data store karta hai. Database se 100x fast. Pattern: pehle cache dekho → hit ho to seedha return, miss ho to DB se laake cache mein daalo.

Kab lagega: **data read-heavy ho aur kam change ho** (product list, profile, config).

Dhyan rakhne wali baatein:
- **Expiration (TTL):** purana data hata do. Bina TTL wala cache memory kha jata hai aur stale data deta hai.
- **Consistency:** DB aur cache ek hi transaction mein nahi hote — thodi der dono alag ho sakte hain. Write par cache invalidate karo.
- **Eviction policy:** cache full hote hi kuch nikalna padta hai — **LRU (Least Recently Used)** sabse popular.
- **Failures:** ek cache server = single point of failure. Multiple cache servers alag-alag data centers mein rakho.

## 7. CDN — images aur static files ke liye

CDN static content (images, CSS, JS, videos) user ke **nearest edge server** se serve karta hai. User ko latency kam, aur tumhare origin server par load kam. CDN bill bhi traffic ke hisaab se lagta hai, isliye static cheezon ko cache karna sasta padta hai.

## 8. Stateless web tier + session data

App servers ko stateless banao: request kisi bhi server par ja sakti hai. Session/state **shared store** mein (Redis/Memcached).

Isi ka modern version: **JWT/signed token** — state client ke paas, server sirf signature verify karta hai. Trade-off: token revoke karna mushkil hota hai.

## 9. Data center, message queue, sharding

- **Multiple data centers:** user ko nearest center se serve karo, aur geo-DNS ya latency-based routing lagao. Data sync unke beech mehnat wala kaam hai.
- **Message queue:** producers (web servers) messages daalte hain, consumers (workers) nikaalte hain. Use karo jab: async kaam ho (video transcode, email bhejna) ya traffic spikes ko buffer karna ho.
- **Database sharding:** data ko key ke hisaab se multiple DBs mein baant do. Aakhri option hai — pehle replicas, cache, read/write split se kaam chalao. Sharding se joins aur cross-shard transactions tootte hain.
- **Monitoring & logging:** metrics (latency, QPS, error rate) + logs centralized karo. Bina monitoring ka scale blind scale hai.

## Interview mein kya bolna hai

- Pehle clarify karo: users kitne, read/write ratio kya, data relational hai ya nahi
- Journey order mein bolo: single server → DB alag → LB/stateless → replicas → cache → CDN → queue → sharding
- Har brick ke saath ek trade-off bolo (sharding se joins tootte hain, cache se inconsistency)
- Sizing mat bhoolo: "1M read/s ke liye N replicas chahiye"
- Bol do ki sharding aakhri option hai — pehle cache + replicas se try karo
- Monitoring ko design ka hissa banao, baad ki soch nahi
