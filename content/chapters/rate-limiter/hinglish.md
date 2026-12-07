# Rate Limiter — Hinglish mein

Har free API ka sabse pehla dushman hota hai — ek user jo loop likh ke 1 second mein 10,000 requests phenk de. Rate limiter wahi gatekeeper hai jo bolta hai: *"bhai thoda aaram kar, limit hai."* Is chapter ke baad tumhe 5 algorithms, unka trade-off, aur interview ka ready answer — teeno samajh aa jayenge.

## 1. Rate Limiter hota kya hai?

Socho ek club ka bouncer. Uske paas list hai ki kitne log andar ja sakte hain, aur wo har bande ko count karta hai. Rate limiter system design mein bhi yahi karta hai: har request ko count karta hai aur ek **fixed quota** se zyada ho jaye to request ko **reject** kar deta hai — typically `429 Too Many Requests` response ke saath.

Technically: ek aisa component jo decide karta hai ki *abhi wali request* allowed hai ya nahi, based on kitni traffic us entity (user, API key, IP) ne already bheji hai.

## 2. Zaroorat kyun hai?

- **DoS/bad traffic rokna:** Koi attacker ya buggy client agar 100x traffic phenke to poori service gir sakti hai. Limit ek circuit ka kaam karti hai.
- **Cost bachana:** Har request ka server par paisa lagta hai. Aaj kal har API (OpenAI, Google Maps) per-call billing deti hai — limit ke bina bill phat jayega.
- **Fair usage:** 1 user poori bandwidth kha jaye to baaki 10,000 users ko slow mile — ye kisi product mein chalta nahi.
- **Overload se bachna:** Database par 1 burst aaya, connection pool saturated, poora system kuch der ke liye dead. Rate limiter burst ko pehle hi kaat deta hai.

> 💡 **Yaad rakh:** Interview mein "kyun" ka answer 3 words mein — *abuse, cost, fairness.* Iske baad ek example do: *"Twitter ke public API 100 req/15min dete hain per user."*

## 3. Kahan lagta hai? (Placement)

Teen options hain:

1. **Client-side** — bilkul unreliable, attacker ise hata dega. Sirf UX smoothness ke liye (agla tap kab kar sakte ho).
2. **Server-side (app ke andar)** — kaam karta hai, lekin har service mein same logic likhna padega.
3. **API Gateway / Middleware** — sabse achha. Ek jagah likho, saari services automatically protected.

Production mein answer: **server side, ideally API gateway/middleware layer par**, kyunki wahan ek jagah se centrally manage hota hai.

## 4. Ek request ka safar

Client → middleware (rate limiter) → counter check (Redis jaisa fast store) → allowed? → backend : reject.

Check **< 1ms** mein hona chahiye, warna har request par 100ms ka latency tax lagega — isliye counters in-memory/Redis mein rakhte hain, DB mein nahi.

## 5. Paanch algorithms (yahi asli khel hai)

### Token Bucket

Bucket hai jisme tokens bharte jaate hain fixed rate se (jaise gullak). Har request ek token leti hai, token nahi to reject. Bucket ka size = burst capacity.

- ✅ Simple, memory kam, burst allow karta hai
- ❌ Do parameters tune karne hain: bucket size aur refill rate
- Aaj kal sabse zyada used (Uber ka rate limiter isi pe hai)

### Leaking Bucket

Bucket niche se leak hota hai fixed rate par — matlab output hamesha **constant speed**. Requests upar se aati hain, queue (FIFO) mein baithti hain.

- ✅ Smooth, constant outflow — downstream service ko kabhi burst nahi milega
- ❌ Burst aaya to queue lambi, purani requests delay hoti hain; recent requests ke liye jagah kam

### Fixed Window Counter

Time ko fixed windows mein baato (jaise har 1 minute). Har window ka apna counter.

- ✅ Sabse simple, bahut kam memory
- ❌ **Window boundary bug:** 59th second par 100 requests + 61st second par 100 requests = aapki limit 100/min hai, phir bhi 2 second mein 200 requests nikal gayi. Interview mein ye zaroor mention karo.

### Sliding Window Log

Har request ka timestamp store karo; last 60 seconds ke timestamps count karo — window smoothly slide hoti hai.

- ✅ Sabse accurate, koi boundary problem nahi
- ❌ Memory: 1000 req/s par 60,000 timestamps per user — distributed setup mein ye toot jata hai

### Sliding Window Counter (⭐ hybrid)

Fixed window ke counters + sliding log ki accuracy ka combination. Current window ka count + previous window ka count × (us window ka kitna portion pass ho chuka) — weighted average.

- ✅ Memory almost fixed-window jitni, accuracy bahut behtar
- ❌ Approximation hai — strictly perfect nahi, lekin production ke liye kaafi

> 📊 *Paanch algorithms ke diagrams `lesson.md` mein hain — "Rate Limiting Algorithms" section dekhna.*

**Interview shortcut:** *Start with token bucket (default), sliding window counter bolo agar accuracy chahiye, sliding log sirf tab bolo jab volume chhota ho.*

## 6. Distributed setup mein problem

50 servers hain — har apna counter rakhega to limit 50 guna badh jayegi. Isliye counters **centralized shared store** (Redis) mein.

Par yahan do problem:

1. **Race condition:** 2 servers ek saath check karein ki "2 quota bacha hai" dono ne 1-1 use kar liya → limit triple ho gayi. Solution: **atomic operations** — Redis ka `INCR` (single command) ya **Lua script** (check + increment ek hi step mein).
2. **Store down:** Redis gaya to kya? Ye classic trade-off hai — *availability vs correctness*. Options: fail-open (traffic aane do, risk lo) ya fail-closed (sab block, safety first). Public API ke liye usually fail-open with alerting.

> ⚠️ **Yaad rakh:** "Counters kahan store karoge?" ka answer — *Redis, atomic INCR, race condition ke liye Lua script.* Bas, interviewer khush.

## 7. Interview mein kya bolna hai

- Requirements: kitne users, kya limit (per user? per IP? per API key?), distributed ya single node
- Algorithm choose karo with 1 line reason: *"Token bucket — burst support chahiye, memory bhi kam"*
- Placement: **API gateway/middleware**, server-side
- Storage: Redis + `INCR`/Lua for atomicity
- Response: `429 Too Many Requests` + `Retry-After` header
- Monitoring: rejected request % track karo — limit zyada tight ho to legit users suffer kar rahe hain
- Fail strategy: limiter down hone par fail-open vs fail-closed ka trade-off bolo
