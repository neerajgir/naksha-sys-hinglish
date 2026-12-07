# Unique ID Generator — Hinglish mein

Har order, har tweet, har message ko ek unique ID chahiye — aur wo ID aise ho ki 100 servers bina kisi central lock ke 10,000+ IDs per second bana sakein, aur ID se hi pata chale ki ye kab bani. Is chapter mein pehle 3 tarike kyun fail hote hain, phir Twitter ka Snowflake — bit by bit.

## 1. Requirement kya hain?

Ek distributed system ke liye ID generator ki list chhoti hai par strict:

- **Unique** honi chahiye — kabhi kabhi duplicate nahi
- **64 bits** ke andar fit ho (number honi chahiye, string nahi)
- **Date se sortable** — badi ID = nayi ID, isliye time ke saath badhti rahe
- Throughput: **10,000+ IDs per second**
- Time ke saath increase kare, lekin strictly `+1` nahi — distributed hai, wo constraint chhodo

Yaad rakho: auto-increment (`1, 2, 3...`) single database mein perfect chalta hai, par 100 servers har ek dusre se pooch-kar ID lein to har insert par network round-trip — latency phat jayegi. Isliye distributed tarike chahiye.

## 2. Teen alternatives — aur kyun nahi

**Multi-Master Replication:** Database ke `auto_increment` mein step `k` de do — server 1 ko `1, 4, 7...`, server 2 ko `2, 5, 8...`. Drawbacks: datacenters ke beech scale karna mushkil, **IDs hamesha time se increase nahi hoti** (do server beech mein aapas mein interleave kar sakte hain), aur servers add/remove hue to re-allocation ka jhunjhata.

**UUID:** 128-bit, har server bina coordination ke khud bana le — scale to bahut achha. Par do problems: **64-bit requirement todta hai** (128 bit), aur **time se sortable nahi** (random looking, numeric bhi nahi ho sakta). Index mein bhi bura karta hai.

**Ticket Server:** Ek central DB server IDs assign kare. Simple, numeric IDs. Par — **single point of failure** (wo gaya to ID generation band), aur bahut servers par synchronization challenge.

> 💡 **Yaad rakh:** Interview mein 3 options ka 1-liner ready rakho — *multi-master = time order nahi, UUID = 64-bit nahi + sortable nahi, ticket server = SPOF.* Phir Snowflake ko unke against present karo.

## 3. Snowflake — 64 bits ka anatomy

Twitter ka answer: **ID ko sections mein baant do**, har section alag cheez identify kare. 64 bits ka layout:

| Section | Bits | Kya batata hai |
|---|---|---|
| Sign bit | 1 | Hamesha `0` (positive number) |
| Timestamp | 41 | Custom epoch se milliseconds (Twitter ka epoch `1288834974657` = Nov 04, 2010, 01:42:54 UTC) |
| Datacenter ID | 5 | `2^5 = 32` datacenters |
| Machine ID | 5 | `2^5 = 32` machines per datacenter |
| Sequence | 12 | Usi millisecond mein kitni IDs ban gayi — max `2^12 = 4096` |

Kaam kaise karta hai: time badhega → timestamp field (sabse significant bits) badhega → poori ID badhi. Ek hi millisecond mein 4095th ID ke baad sequence `0` par reset hota hai, jab tak next millisecond na aa jaye. Do machines par **datacenter ID + machine ID alag** hain, isliye unki IDs kabhi clash nahi hongi — bina kisi coordination ke.

> 📊 *Snowflake ke bit breakdown ka diagram `lesson.md` mein hai — "Twitter Snowflake Approach" section dekhna.*

## 4. Numbers — capacity ka hisaab

- **1 machine ki theoretical limit:** 4096 IDs/ms = **4096,000 IDs/sec** (4.096 million). Requirement 10,000/sec thi — matlab ek machine 400 guna zyada de sakti hai.
- **Cluster:** 32 DCs × 32 machines = **1024 machines**, har ek 4.096M/sec → poora system absurdly over-provisioned hai requirement se.
- **41 bits timestamp ki lifespan:** 2^41 ms ≈ **69.7 years** — custom epoch se lekar ~70 saal tak kaam karega.
- Isi liye section tuning possible hai: agar 100 saal chahiye ya IDs/sec kam hain, to timestamp ke bits badha-do, sequence ke ghat-do — layout fix nahi hai, requirement se tune hota hai.

## 5. Clock sync — yahan asli khatra yahi hai

Snowflake maan raha hai ki sab machines ka clock roughly synced hai. **NTP (Network Time Protocol)** se clocks sync rakhte hain, par NTP perfect nahi — drift hua to ek machine ne purane timestamp par ID bana di, jo pehle ban chuki ho sakti hai. Practical answers: clock skew ko tolerate karo (NTP monitoring), aur machine IDs strictly unique rakho (assignment centrally, jaise config/ZooKeeper se).

Second operational point: ID generator **mission-critical** hai — har write ka hissa hai. Isliye redundancy + failover: generator instances alag rakho, aur agar ek machine hi block ho jaye to uska machine ID kisi healthy instance ko de do.

> ⚠️ **Yaad rakh:** Interview mein "clock kya hua to?" ka answer — *NTP se drift minimize, unique machine IDs centrally assign, aur overflow (4096/ms limit) par sequence wait kare next millisecond ka.* Ye teen point bol diye, interviewer aage nahi jayega.

## Interview mein kya bolna hai

- Requirements: unique + 64-bit + time-sortable + 10,000 IDs/sec
- 3 alternatives quickly reject: multi-master (no time order), UUID (128-bit, not sortable), ticket server (SPOF)
- Snowflake layout by heart: **1 sign + 41 timestamp + 5 DC + 5 machine + 12 sequence = 64**
- Capacity: 4096 IDs/ms/machine, 32×32 = 1024 machines, 41 bits ≈ 69.7 years
- Uniqueness ka logic: timestamp alag machines par + machine ID alag → bina coordination ke unique
- Risks: clock drift (NTP), sequence overflow (wait next ms), mission-critical (redundancy + failover)
