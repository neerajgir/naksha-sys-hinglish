# Design a Web Crawler — Hinglish mein

Web crawler wo robot hai jo internet ko chalta hai — page padhta hai, links nikaalta hai, aur agle page par jaata hai. Googlebot din mein karodo pages crawl karta hai. Interview mein ye chapter tumhe sikhata hai **politeness, priority aur dupes** — teen cheezein jo har "fetch kar ke aage badho" wale system mein aati hain.

## 1. Crawler karta kya hai?

Ek seed URL se shuru karo → page download karo → us page mein se naye links nikaalo → unhe queue mein daalo → repeat. Matlab web ko ek **directed graph** maano: pages nodes, links edges.

Kahan use hota hai: search engine indexing (Googlebot), web archiving (Library of Congress), web mining (financial reports), copyright monitoring.

## 2. Char bade challenges

- **Scalability:** billions pages — 1 server se nahi hoga, parallelize karna padega.
- **Robustness:** internet par bad HTML, crash hote servers, malicious links — sab milega. Crawler ko in sab ke saath chalna hai.
- **Politeness:** ek hi website par saikdon requests ek second mein mat bhejo — unka server gir jayega aur tumhara IP ban ho jayega.
- **Extensibility:** aaj HTML, kal images ya PDFs — naya type bina sab kuch tod ke add ho.

## 3. Requirements (numbers ke saath)

- 1 billion pages/month = **~400 pages/second**, peak **800 QPS**.
- Sirf **HTML** content.
- Naye aur updated pages track karo.
- **Duplicate content ignore** karo.
- Data **5 saal** store karo — ~**30 PB**, taaki hash comparison se dedupe ho sake.

## 4. High-level flow

Seed URLs → **URL Frontier** (download queue) → **HTML Downloader** (DNS resolve karke page fetch) → **Content Parser** (valid hae? galat HTML phenko) → **Content Seen?** (hash se duplicate check) → naya content → **Content Storage** (disk) + **URL Extractor** (links nikaalo) → **URL Filter** (blacklist/errors hatao) → **URL Seen?** (pehle visit kiya?) → Frontier mein wapas.

Ek line mein: **frontier se lo, fetch karo, parse karo, dedupe karo, naye links dhoondo, frontier mein daalo.**

## 5. DFS ya BFS?

Graph traversal ke liye **BFS** use karo — web bahut gehra hai, DFS recursion mein doob jayega. Par plain BFS mein problem: sab pages barabar nahi hote. Important page (BBC news) ko pehle crawl karna chahiye, kisi spam page ko baad mein.

Isliye frontier do hisson mein banta hai: **front queues** (priority) + **back queues** (politeness).

## 6. URL Frontier ka design (sabse important part)

**Politeness:** ek host par ek waqt mein **ek hi request**, aur consecutive requests ke beech delay.
- Host → queue mapping rakho (queue router + mapping table).
- Har queue ko ek worker thread handle kare, sirf usi host ke URLs.
- Mapping table se pata chale koi host kis queue mein hai, worker usi se khinchta hai.

**Priority:** URL ko priority score do (PageRank, update frequency, importance).
- Prioritizer score nikaale, front queues bana de — high priority queue zyada baar select hoti hai.
- Queue selector random choose kare, par high-priority queues ki taraf jhukao.

**Frontier = Front queues (priority routing) + Back queues (politeness).**

> 💡 **Yaad rakh:** Ek line jo interviewer khojta hai — *"Frontier do-level hai: front queues priority decide karte hain, back queues politeness enforce karte hain."*

## 7. Freshness — wapas kab crawl karo?

Pages badalte rehte hain. Update history ya importance dekh ke recrawl schedule karo: news site ko ghanton mein, ek purani blog post ko hafton mein. Recrawl frequency ek queue ki tarah rakho.

## 8. Downloader ki best practices

- **robots.txt** respect karo — warna legally bhi panga.
- **DNS cache** — same domain ke liye baar-baar DNS lookup mat karo.
- **Short timeout** — slow server par latake mat raho.
- **Geo-distributed crawlers** — user ke kareeb se fetch karo, DNS resolve bhi tez.
- **Consistent hashing** — workers ke beech URLs baanto taaki koi worker overloaded na ho.

## 9. Problematic content se bacho

- **Duplicate content:** content ka **hash** nikaal ke compare karo — same hash = already dekha hua page.
- **Spider traps:** koi site infinite calendar/link banati hai (`/next/next/next/...`). URL length limit, host-wise depth limit lagao.
- **Data noise:** ads, spam, irrelevant pages filter karo.

> ⚠️ **Yaad rakh:** URL dedupe **URL ke string par** karo (normalize karke), content dedupe **content hash par**. Dono alag cheezein hain — interview mein dono bolo.

## Interview mein kya bolna hai

- Requirements: kitne pages/month, HTML-only, 5 saal retention — numbers first
- Components ke naam bolo: frontier, downloader, parser, content-seen, URL-seen
- Frontier ka do-level design (front = priority, back = politeness)
- Politeness: ek host → ek request at a time + delay
- Duplicate: URL normalization + content hash
- Spider traps, robots.txt, DNS cache, timeout
- Freshness policy for recrawl
