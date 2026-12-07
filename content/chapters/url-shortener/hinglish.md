# URL Shortener — Hinglish mein

TinyURL wala system dikhne mein ek line ka hai — long URL daalo, chhota URL mil jaye — par andar 100 million links per day, 10:1 read ratio aur 10 saal ka storage plan chhupa hai. Is chapter mein API, base62 ka math, hash collisions ka scene aur redirect ka flow — sab clear honge.

## 1. Requirements aur numbers

- Shortened URLs **unique** honi chahiye aur **jitna ho sake chhoti**
- **100 million URL generations per day** — 10 saal tak chalne wala capacity
- **10:1 read-to-write ratio** — har 1 shorten ke saath 10 redirect
- 10 saal mein **365 billion records**, ≈ **365 TB** storage → record ≈ 1 KB

Back-of-envelope: 100M ÷ 86,400 ≈ **1,157 writes/sec** average, aur 10:1 se reads ≈ **11,600/sec (~12K QPS)**. Writes itne kam, reads zyada — poora design isi asymmetry par ghoomta hai: **read path cache-first**.

> 💡 **Yaad rakh:** Interview mein pehle ye do number bol do — *100M/day ≈ 1.2K writes/sec, 10:1 read → ~12K QPS.* Phir interviewer ko lagta hai tum estimate karke aaye ho.

## 2. API — sirf do endpoints

1. **URL Shortening:** `POST api/v1/data/shorten` body `{ longUrl }` → response mein `shortURL`
2. **URL Redirect:** `GET api/v1/shortUrl` → `longURL` (301/302 redirect ke saath)

Data model bhi simple: relational table `id (PK), shortURL, longURL` — teen columns, index shortURL par. Yaani: `shortURL` seedha key hai jisse `longURL` milta hai.

## 3. Do flows — shorten aur redirect

**Shortening flow:**
1. Check karo ki `longURL` pehle se store mein hai — **haan to wahi purana shortURL return** (dedupe, aur ye 10:1 ratio ko aur skewed banata hai)
2. Nahi hai to **distributed unique ID generator** se ek unique ID lo (Ch 7 wala snowflake ya auto-incr)
3. ID ko **base62** mein convert karo → ye hai tumhara short code
4. `<id, shortURL, longURL>` mapping DB mein store karo

**Redirect flow:**
1. User ne shortURL click kiya
2. Mapping dhoondo — **pehle cache**, cache miss par DB query
3. `longURL` par redirect

Cache ka fayda: 10,000 reads/sec mein se zyadatar cache se hi nikal jayengi — DB par sirf cold keys ka load.

> 📊 *Shortening aur redirect ke flow diagrams `lesson.md` mein hain — "URL Shortening Flow" aur "URL Redirecting Flow" sections dekhna.*

## 4. Short code kaise banaye — base62 vs hash (yahi asli choice hai)

**Option A: Base62 conversion.** Alphabet `[0-9, a-z, A-Z]` = **62 characters**. Unique ID lo aur use base62 mein badal do. Math: **62^7 ≈ 3.5 trillion** unique 7-char codes — 365 billion URLs ke liye kaafi. Example: ID `2009215674938` → `zn9edcu`. Faida: **collision impossible** (ID unique hai to code unique). Nuksan: length fixed nahi — ID badhta to code bhi kabhi kabhi badhta; aur agar ID `+1` se badhta hai to **agla shortURL guess** ho sakta hai (security concern — isliye random/leap wala ID generator better).

**Option B: Hash + collision resolution.** Long URL ko hash karo (CRC32/MD5/SHA-1), **pehle 7 characters** lo. Fixed length, koi ID generator nahi chahiye. Par hash **collision kar sakta hai** — do long URLs ka same 7-char code. Fix: collision par predefined suffix append karke dobara try (expensive), ya **Bloom filter** se efficiently check karo ki code pehle se to nahi.

| | Base62 | Hash + resolution |
|---|---|---|
| Length | ID ke saath badhti hai | Fixed |
| ID generator | Chahiye | Nahi |
| Collision | Impossible | Possible, resolve karna padta hai |
| Next URL guess | Ho sakta hai (ID +1) | Possible nahi |

**Interview shortcut:** *default base62 (unique ID generator hum already rakhte hain), hash tab bolo jab fixed length mandatory ho.*

## 5. 301 ya 302 — redirect ka type matter karta hai

- **301 (Permanent):** browser cache mein chala jata hai — agli baar request **browser seedhe longURL par jayegi, tumhara shortener service hi nahi dikhega**. Server load minimum, par **click analytics zero**.
- **302 (Temporary):** har baar tumhare service se hokar guzarta hai — **click tracking, source, timestamps** sab milte hain.

Agar product analytics pe depend karta hai (marketing links) → **302**. Sirf permanent link shortening, jahan koi tracking nahi → 301.

> ⚠️ **Yaad rakh:** *"301 vs 302?"* — 1 line answer: *301 = browser cache, no analytics; 302 = har redirect tumhare paas, analytics milta hai.* Ye almost har interview mein poocha jata hai.

## 6. Scaling aur baaki cheezein

- **Web tier:** stateless servers — load balancer ke peeche machines add/remove karo, horizontal scaling clean
- **Database tier:** replication + sharding — 365 TB ek DB mein nahi aayenge
- **Rate limiter:** IP ke basis par limits — spammer 1 din mein 10 lakh links na bana le
- **Analytics:** click counts, referrer, timestamp alag pipeline mein collect karo (write path ko slow mat karo)
- **HA/reliability:** DB replication + fault tolerance — redirect service down ho to poore links dead

## Interview mein kya bolna hai

- Numbers first: **100M/day ≈ 1.2K writes/sec, 10:1 → ~12K reads/sec, 365B records ≈ 365 TB/10 yrs**
- APIs: `POST /shorten {longUrl} → shortURL`, `GET /shortUrl → longURL`
- Short code: **base62 (62^7 = 3.5T combos, collision-free)** vs hash (fixed length but collision) — trade-off bolo
- Flow: dedupe check → unique ID → base62 → store; read = cache → DB
- Redirect: **301 vs 302** — analytics chahiye to 302
- Scale: stateless web tier + DB sharding/replication, read cache se 10x reads absorb, rate limiter per IP
- Security: sequential ID se next code guess ho sakta hai — leap/random ID prefer karo
