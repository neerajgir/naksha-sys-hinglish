# Back-of-the-Envelope Estimation — Hinglish mein

Interviewer bolta hai *"Twitter ke liye QPS estimate karo"* — abhi. Calculator nahi chalta, 2 minute mein number chahiye. Back-of-the-envelope estimation wahi hai: rough calculation, sahi process, gut feeling nahi. Jeff Dean (Google Senior Fellow) ke according ye ek thought experiment hai jo batata hai ki tumhara design requirements puri karta hai ya nahi.

## 1. Ye hota kya hai aur kyun

System design interview mein "kitna traffic aayega?", "kitna storage?", "kitne servers?" — ye sawaal har baar aate hain. Inka exact jawab kisi ko nahi chahiye; **tumhara sochne ka tareeka** chahiye: assumptions lo, numbers ko round karo, unit ke saath likho, aur answer do.

Precision ka chakkar hi mat daalo: `99987 / 9.1` ko `100000 / 10 = 10,000` bana do. Fark 1% se kam hai, aur tumhara time bach gaya.

> 💡 **Yaad rakh:** Interview mein galat exact number se zyada daravna hai *bina assumptions ke guesse* maarnae se. Har number ke saath bolo *"main ye assume kar raha hoon..."* — interviewer ko wahi sunna hai.

## 2. Powers of two — data sizes ka mental map

Storage calculations ka base: `1 KB = 1024 B`, `1 MB = 1024 KB`, `1 GB = 1024 MB`. Estimation trick: `2^10 ≈ 10^3`, `2^20 ≈ 10^6`, `2^30 ≈ 10^9` — matlab 1 MB ≈ 10^6 bytes, 1 GB ≈ 10^9 bytes.

Ye kaam aata hai jab photo ka size × users × photos per user = total storage nikalna ho. Unit hamesha label karo — `5 MB` likho, sirf `5` nahi.

## 3. Latency numbers (ye rakhne layak hain)

Ye numbers 2020 ke hain, relative performance dikhane ke liye:

- **L1 cache access:** 0.5 ns
- **L2 cache access:** 7 ns
- **Main memory access:** 100 ns
- **SSD random read:** 150 µs
- **HDD random seek:** 10 ms
- **Data center ke andar round-trip:** 500 µs
- **Inter-region data center:** 150 ms

Do insights jo interview mein kaam aate hain:
1. **Memory fast hai, disk slow hai.** HDD seek (10 ms) memory access (100 ns) se approx **1 lakh guna** slow hai — isliye *disk seek se bacho*, aur cache lagao.
2. **Internet par data compress karo** — bandwidth bachti hai, latency kam hoti hai.

Ek order-of-magnitude check: data center ke andar ek round-trip 500 µs ≈ memory access ka 5000x. Matlab ek network call = hazaron local memory accesses ke barabar.

> ⚠️ **Yaad rakh:** Poora table rakhne ki zaroorat nahi — 4 numbers ka order yaad rakho: *memory 100 ns, SSD 150 µs, DC trip 500 µs, inter-region 150 ms.* Baaki relative inference se nikal loge.

## 4. Availability = "nines"

Availability percentage se **downtime per year** nikalte hain:

- **99% (2 nines):** ~3.65 days/year band
- **99.9% (3 nines):** ~8.8 hours/year
- **99.99% (4 nines):** ~52 minutes/year
- **99.999% (5 nines):** ~5.3 minutes/year
- **99.9999% (6 nines):** ~31.56 seconds/year

Cloud providers (Amazon, Google, Microsoft) apne SLA (Service Level Agreement) **99.9% ya usse upar** rakhte hain. Ek extra nine matlab downtime 10x kam — aur bahut zyada paisa.

## 5. Poora example: Twitter ki QPS aur storage

Assumptions (ye interviewer ke saath agree karke likhi jati hain):
- **300 million MAU**, uska **50% DAU** → 150M DAU
- Har user **2 tweets/day**, **10% tweets mein media**, retention **5 years**

**QPS:**
- Tweets per day = 150M × 2 = **300M tweets/day**
- Average QPS = 300M ÷ (24 × 3600) ≈ **3500 QPS**
- Peak QPS = 2 × 3500 ≈ **7000 QPS** (traffic uniform nahi hoti)

**Storage (media):**
- Ek tweet: `tweet_id` 64 bytes, `text` 140 bytes, `media` 1 MB
- Daily media = 150M × 2 × 10% × 1 MB = **30 TB/day**
- 5-year storage = 30 TB × 365 × 5 ≈ **55 PB**

Note karo text storage kyun nahi gini — 140 bytes × 300M ≈ 42 GB/day, media ke muqable negligible. Ye bhi ek skill hai: *kya skip karna hai*.

> 💡 **Yaad rakh:** *Peak QPS ≈ 2 × average QPS* — ye thumb rule interview mein bina puche bolo, immediately credible lagta hai.

## 6. Estimation ke 4 tips

1. **Rounding:** `99987 / 9.1` → `100000 / 10 = 10,000`. Process matter karta hai, precision nahi.
2. **Assumptions likh do** whiteboard/paper par — baad mein wapas refer kar sakte ho, interviewer ko bhi dikhta hai.
3. **Units label karo:** `5 MB` likho, sirf `5` nahi — ambiguity estimation ka sabse bada dushman hai.
4. **Common scenarios** par practice: QPS, peak QPS, storage requirements, cache requirements, number of servers.

## 7. Interview mein kya bolna hai

- Pehle assumptions bolo: *"300M MAU, 50% DAU, 2 tweets/user/day"* — phir calculate karo.
- Rounding openly karo: *"300M ÷ 86,400 ≈ 3500 QPS, peak double = 7000"* — speed dikhao.
- Latency numbers se design validate karo: *"HDD 10ms seek — isliye read-heavy path par cache mandatory hai."*
- Storage bhi ek line mein: *"30TB/day media × 5 years ≈ 55PB — isliye object storage + retention policy chahiye."*
- End mein sanity check: *"7000 peak QPS par 20 servers (har ek 500 QPS) kaafi hain"* — se number ko hardware se jodo.
