# Naksha — System Design, Hinglish mein

Personal system-design learning site. Source: public repo
[liquidslr/system-design-notes](https://github.com/liquidslr/system-design-notes) (28 chapters,
diagrams included). Har chapter par: original lesson (English, read-only import), **Hinglish notes**,
**JS code snippets**, practice **tasks**, **quiz**, **written design questions**, browser mein
chalne wale **coding challenges** (tests lab mein hi run hote hain), aur **7 live simulators**
jisme concepts ko haath se ghumake samjha jaata hai.

**Live site:** [naksha-sys-hinglish.vercel.app](https://naksha-sys-hinglish.vercel.app/)
**Author:** [neerajgir](https://github.com/neerajgir) · X: [@NG2374](https://x.com/NG2374)

---

## Run karo

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm run start
```

## Repo se content dobara sync karo

```bash
node scripts/import-content.mjs   # repo clone → lesson.md + images + curriculum.json regenerate
```

> `content/chapters/<slug>/lesson.md` import script se banta hai — **edit mat karo** (overwrite ho jayega).
> Baaki teen files site ki apni content hain:
> `hinglish.md` (Hinglish theory), `code.json` (JS snippets), `practice.json`
> (quiz + questions + tasks + coding challenges). Schema aur tone rules: `CONTENT-GUIDE.md`.

## Validate karo

```bash
node scripts/verify-content.mjs    # har challenge ka reference solution tests pass kare?
node scripts/verify-snippets.mjs   # har snippet syntax-valid hai?
```

## Progress

Browser `localStorage` (`naksha.progress.v1`) mein save hota hai: chapter completion, quiz score,
challenge pass. Home page ka route map isi se bharta hai. Theme preference (`naksha.theme.v1`)
bhi localStorage mein — light/dark, pre-paint script se flash nahi hota.

## Structure

- `content/curriculum.json` — 6 modules, 28 chapters (import script generated)
- `content/chapters/<slug>/` — per-chapter content (lesson + hinglish + code + practice)
- `public/ch/<slug>/images/` — repo se copied diagrams (392 images)
- `src/app/` — home + `/chapters/[slug]` + `/simulators` pages
- `src/components/` — RouteMap, ScalingHero, CodeLab, Quiz, ChapterNav, SiteHeader, SiteFooter…
- `src/components/simulator/` — 7 interactive simulators + shared UI kit
- `src/lib/simulators.ts` — simulator registry (chapter mapping, accents)
- `src/lib/theme.tsx` — dark mode store (`useSyncExternalStore` pattern)
- `scripts/` — import-content, verify-content, verify-snippets, shot (headless screenshot)

---

## Simulators — deep knowledge guide

Har simulator ek real production concept ka working model hai. Diagrams static nahi — sliders
ghumao, server maro, burst bhejo, system ka behaviour live dekho. Yahan har ek ka deep explanation
aur real-life usage:

### 1. Request ka safar (Request Lifecycle)

**Kya dikhata hai:** Browser se database tak ek HTTP request ka poora time budget — DNS lookup,
TCP + TLS handshake, server compute, DB query, page download. Har hop ka ms breakdown, sliders se
RTT/server/db/files adjust, aur "network wait vs asli kaam" ka split.

```
browser ──DNS──► resolver          (0 ms cached, ~20 ms cold)
        ──TCP+TLS──► server        (2 × RTT — handshake ke 2 round trips)
        ──req+db──► server+DB      (compute + query time)
        ◄──download── files        (40 files × ~3 ms, HTTP/2 multiplexed)
```

**Seekh:** Door ka user (high RTT) hamesha slow rahega — chahe server 1 ms mein jawab de.
Isliye CDN aur edge regions exist karte hain. Slow query toggle karo (400 ms ORDER BY scan) —
poora p50 bigad jaata hai.

**Real-life usage:**
- Netflix/YouTube edge poore duniya mein rakhte hain taaki RTT kam ho
- Slow query alerting: ek bura index poore page ko 10x kar deta hai
- HTTP/2 multiplexing: 40 files ek hi connection par — per-file connection nahi

### 2. Load Balancer

**Kya dikhata hai:** Teen policies live — round-robin, least-connections, weighted. Requests
animate hote hue servers par jaati hain. Ek server ko "kill" karo: LB health-check se usse hata
deta hai, traffic baaki servers par redistribute. Saare down = 503.

```
              ┌── app 1  (1 active · 3 done)
clients ──► LB├── app 2  (✗ DOWN — health check fail)
              └── app 3  (2 active · 5 done)
```

**Seekh:** Health check hi LB ka asli kaam hai — routing rule nahi, failure detection.
Weighted policy tab kaam aata hai jab servers alag-alag size ke hon (c5.2xlarge vs t3.small).

**Real-life usage:**
- Nginx/HAProxy/ALB — sab yehi teen policies offer karte hain
- Rolling deploys: naye version wale servers ko drain karne se pehle "kill" simulate karo
- Single point of failure: ek hi LB = poori site ka 503 — isliye LBs bhi redundant hote hain

### 3. Cache Hit / Miss

**Kya dikhata hai:** Zipf traffic (top 3 keys ~60% traffic) par cache ka effect. TTL slider,
hot keys, hit/miss/evict live log, aur DB par girta bojh. Cache off karo — DB har request khaata hai.

```
hit rate ~90% (zipf + cache on)     DB load: 10% of traffic
hit rate 0%  (cache off)            DB load: 100% of traffic
```

**Seekh:** 80/20 real hai — thode keys ka zyada traffic. Chhota cache bhi bada hit-rate deta hai.
TTL trade-off: lamba TTL = stale data, chhota TTL = zyada misses.

**Real-life usage:**
- Redis/Memcached har bade product mein — Twitter timelines, product pages, session store
- CDN = geographic cache; browser cache = client-side cache; Redis = app-level cache
- Thundering herd: ek hot key expire + 1000 concurrent misses = DB stampede — single-flight locking iska ilaaj

### 4. Consistent Hashing

**Kya dikhata hai:** Keys ring par baithti hain (0–1000), nodes bhi. Node down karo — ring mode
mein sirf us arc ki keys hilengi (~1/N). Modulo mode switch karo — wahi node down, **saari** keys
ka owner badal jaata hai. Ye hi consistent hashing ka poora point hai.

```
ring mode:  node down → ~10% keys moved (sirf padosi arc)
modulo:     node down → 100% keys moved (hash % N badal gaya)
```

**Seekh:** Ring mein node add/remove sirf local reshuffle karta hai. Isliye Cassandra, DynamoDB,
Redis Cluster, CDNs sab yahi use karte hain. Virtual nodes (har node ring par multiple positions)
se spread aur uniform hota hai.

**Real-life usage:**
- Redis Cluster slots, Cassandra tokens, DynamoDB partitions — sab consistent hashing
- Discord/WhatsApp-style sharding: user ID ring par, servers add hote raho bina global reshuffle
- CDN edge assignment: content hash se kaunsa edge serve karega

### 5. Message Queue

**Kya dikhata hai:** Producer rate vs consumer capacity. Burst bhejo — queue backlog badhta hai,
consumers dheere-dheere khaate hain. Backlog bar, avg wait time, done count live. Producer capacity
se tez raha to backlog kabhi khatam nahi hota — yahi backpressure hai.

```
producer 5/s ──► [queue ▓▓▓▓▓▓ 12 waiting] ──► consumer ×2 (0.7 jobs/s each)
capacity 1.4/s < 5/s  → backlog ∞ (queue phategi)
```

**Seekh:** Queue problem hide karti hai, solve nahi karti. Sustained rate > capacity = infinite
backlog. Consumers scale karo ya producer throttle karo.

**Real-life usage:**
- Kafka/RabbitMQ/SQS — order processing, email sending, video encoding, notification fan-out
- Flash sale (Flipkart Big Billion Days): burst queue mein buffer hota hai, checkout nahi toota
- Retry + dead-letter: worker fail → job wapas queue mein → baad mein dobara

### 6. Rate Limiter

**Kya dikhata hai:** Token bucket live — tokens fixed rate se bharte hain, max capacity tak.
"1 request", "Burst ×5", "Attack ×15" buttons. Bucket khaali = 429. Log mein allowed/rejected
history. Refill rate aur capacity sliders.

```
bucket: [██████░░░░] 6/10 tokens
refill: 2/s · request = 1 token · khaali = 429 Too Many Requests
```

**Seekh:** Capacity = burst allowance, refill rate = sustained throughput. Attack ×15 dabao —
pehle kuch allowed (bucket mein tokens the), phir sab 429. Yahi sliding window / token bucket
algorithms ka core hai.

**Real-life usage:**
- API rate limits: GitHub 5000 req/h, Stripe, Twitter/X — sab token bucket family
- Login brute-force protection, OTP spam prevention
- Client-side: exponential backoff 429 milne par (Retry-After header respect)

### 7. Scaling Playground

**Kya dikhata hai:** Poora hockey-stick curve, khud banaya hua. Users, app servers, cache layer,
DB replicas, DB capacity — sab sliders. Utilization cross karte hi p50 latency cliff se girna
shuru hoti hai. Healthy / headroom kam / overloaded status live.

```
users 50k → tps 2500 → servers 5 (util 100%) → p50 ~2000ms ⚠
+cache (hit 85%) → db load 85% kam → p50 wapas ~150ms ✓
```

**Seekh:** 70% utilization par ruko — 96% par queue math phat jaata hai (queueing theory:
wait time utilization ke saath hyperbolically badhta hai). Cache DB bachata hai, replicas
reads baant te hain — lekin physics nahi badalte: door ka user hamesha slow rahega.

**Real-life usage:**
- Capacity planning: "Black Friday ke liye kitne servers?" — yahi model backend mein chal raha
- DB replication: primary writes, replicas reads — read-heavy products ka standard setup
- Autoscaling trigger: CPU/utilization threshold ~70% — cliff se pehle scale-out

---

## Concepts map (simulator ↔ chapter ↔ real system)

| Simulator | Chapter | Real system example |
|---|---|---|
| Request ka safar | scaling | Browser → CDN → LB → app → DB, har production request |
| Load Balancer | scaling | Nginx, HAProxy, AWS ALB, Cloudflare |
| Cache Hit/Miss | scaling, key-value-store | Redis, Memcached, CDN, browser cache |
| Consistent Hashing | consistent-hashing | Cassandra, DynamoDB, Redis Cluster, Discord |
| Message Queue | distributed-message-queue, notification-system | Kafka, RabbitMQ, SQS |
| Rate Limiter | rate-limiter | GitHub API, Stripe, login protection |
| Scaling Playground | scaling, back-of-the-envelope-estimation | Capacity planning, autoscaling |

---

## Tech

- Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4, TypeScript strict
- Content: markdown + JSON, import-time validated
- Dark mode: token-based (`.dark` class + CSS vars), pre-paint script, `localStorage` persist
- Simulators: `requestAnimationFrame` + deterministic jitter, `prefers-reduced-motion` respect
- Palette: blueprint style — wire `#2540d9` (light) / `#7d9bff` (dark), signal `#e0870a`

## License / Credits

Original notes: [liquidslr/system-design-notes](https://github.com/liquidslr/system-design-notes)
(System Design Interview — Alex Xu). Hinglish layer, code, practice, simulators: this site.
