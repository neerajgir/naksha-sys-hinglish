# Key-Value Store — Hinglish mein

Redis jaisa system sirf "bada dictionary" nahi hai — jab data 100 servers par baanta jaye, tab har `get` ke peeche consistent hashing, quorum aur replica ka poora khel chalta hai. Is chapter mein wahi seekhenge: kaise banaate hain ek distributed key-value store jo scalable bhi ho, available bhi, aur latency bhi kam rakhe.

## 1. Key-Value Store hota kya hai?

Sabse simple NoSQL model: **key → value** pairs, jahan har key unique hai. Do hi APIs: `put(key, value)` aur `get(key)`. Values chhoti hoti hain — typically **10 KB se kam** (session data, user profile fields, feature flags). Bade documents ya images yahan nahi aate.

Single server par Ise ek **hash table** (in-memory) mein rakh lo — O(1) lookup. Do optimizations: data **compress** karo, aur kam-access wali cheezein **disk** par daal do. Limitation seedhi hai: 32 GB RAM wali machine mein 100 GB data nahi aayega, isliye **distributed approach** zaroori hai.

## 2. CAP theorem — pehla trade-off

Distributed system teen guarantee deta hai:

- **Consistency:** ek hi waqt par har client ko same data dikhe
- **Availability:** node down ho tab bhi har request ka response aaye
- **Partition tolerance:** network partition (nodes ke beech connection tootna) ke baad bhi system chalta rahe

CAP kehti hai — **teen mein se do hi**. Aur kyunki network failure unavoidable hai, partition to hoga hi; isliye real-world mein **CA system exist hi nahi karta**. Bachte hain do options:

- **CP:** consistency + partition tolerance, availability sacrifice (banking — stale balance dikhana allowed nahi)
- **AP:** availability + partition tolerance, thoda stale data chalega (social feed)

Example scene: node n3 down hai. CP choose kiya to n1/n2 par **writes block** karne padenge (n3 tak sync nahi ho payega). AP choose kiya to reads chalte rahein — stale values dikhein to chalega, partition khatam hote hi sync ho jayega.

> 💡 **Yaad rakh:** Interview mein CAP ka mature answer — *"partition to inevitable hai, to asli choice consistency vs availability hai."* Bas, phir ek example: *bank = CP, feed = AP.*

## 3. Data partitioning — consistent hashing

Data evenly baatne ka tarika: **consistent hashing**. Har server ring par **virtual nodes** ke saath baithta hai; key ka hash nikalo, ring par clockwise chalte hue pehle node par data rakh do.

Do fayde: (1) naya server aaya → sirf uske aas-paas ki keys move hoti hain, baaki mapping stable; (2) **virtual nodes** se heterogeneity — badi machine 200 vnodes, chhoti 50, capacity ke proportional. Sirf physical nodes rakhe to 4x badi machine 4x zyada load nahi le paati.

## 4. Replication + Quorum — availability ka asli khel

Har data ko **N servers** par copy karo (typically **N = 3**): key ki position ring par nikaalo, clockwise chalte hue pehli N nodes replicas. Replicas **alag datacenters** mein rakho — ek DC gaya to bhi data bacha rahega.

Ab consistency ka hisaab — **Quorum Consensus**:

- **W:** write tab success, jab W replicas ne ack kar diya
- **R:** read tab success, jab kam se kam R replicas se response aaye
- Golden rule: **W + R > N → strong consistency** (kam se kam ek replica overlap karta hai, isliye stale read nahi milega)
- Typical config: **N = 3, W = R = 2**
- Fast read chahiye: **R = 1, W = N** | fast write chahiye: **W = 1, R = N**
- W + R ≤ N hue to strong consistency guarantee khatam

Consistency models teen hain: **strong** (hamesha latest write dikhe), **weak** (agla read purana bhi ho sakta hai), **eventual** (thodi der mein sab replicas barabar ho jayenge).

## 5. Conflict resolution — versioning aur vector clocks

Replication ke saath inconsistency aati hi hai. Do servers ne ek saath data modify kar diya → do **versions** ban gaye. Versioning ka matlab: har modification ko ek naya **immutable version** maano.

**Vector clock** = data ke saath `[server, version]` pairs ka set. Rules:

- Data server Si par update hua → uska counter **increment** karo, ya naya entry add karo
- Version X **ancestor** hai Y ka agar X ke sab counters ≤ Y ke hain
- Kisi ek counter mein X ka value Y se zyada ho to dono **siblings** (conflict) — ab application ya client decide karega kaunsa value sahi hai

Do drawbacks: client ka logic complex ho jata hai, aur zyada updates par vector clock **size badhti** hai — trimming chahiye.

> ⚠️ **Yaad rakh:** Conflict ka answer interview mein — *"vector clock se conflict detect karte hain, resolve application-specific logic se."* Vector clock khud resolve nahi karti, sirf batati hai ki conflict hai.

## 6. Failures — teen tarah ke, teen alag tarike

**Detection:** ek server ke bolne par maano mat — kam se kam **2 independent sources** chahiye. **Gossip protocol:** har node apna heartbeat counter badhata hai aur random nodes ko heartbeat bhejta hai; kisi member ka heartbeat der tak na badhe to wo **offline** declared. Jaise classroom mein whisper fail hota hai.

**Temporary failure:** node thodi der ke liye down — **sloppy quorum**: ring par pehli W **healthy** nodes chuno (offline nodes ignore) aur wahan likh do. Node wapas aaye to **hinted handoff** se usse saare changes push karo — consistency wapas.

**Permanent failure:** replicas dobara sync karni — **Merkle tree** banao. Leaves par individual data blocks ke hash, upar jaake parent hash, top par **root hash**. Do replicas ke root hash compare karo: match = consistent, mismatch = child hashes recursively compare aur sirf **inconsistent bucket** sync karo. Poora data transfer karne ki zaroorat nahi.

> 📊 *CAP, replication ring aur Merkle tree ke diagrams `lesson.md` mein hain — "CAP Theorem" aur "Handling Failures" sections dekhna.*

## 7. Read/Write path (Cassandra style)

**Write path:** request aayi → pehle **commit log** (disk) par persist, taaki crash ke baad recovery ho → data **memory cache** mein → cache full hui to disk par **SSTable** (Sorted String Table) flush. Random disk write nahi hota, isliye write fast rehti hai.

**Read path:** sabse pehle **memory cache** check → miss hua to **Bloom Filter** poochta hai ki key SSTables mein hai ya nahi (false positive ho sakta hai, false negative nahi) → mil gaya to data return.

💡 Bloom filter ka fayda: 10 SSTables mein blind scan karne ke bajaye sirf 1–2 mein jao — read latency aadhi.

## 8. Final architecture

Client → **coordinator** (proxy node) → consistent hashing ring → N replicas. System poora **decentralized**: har node pe same responsibility, koi single point of failure nahi, aur nodes add/move automatic. Client ko sirf `get`/`put` API dikhti hai — baaki complexity andar hai.

## Interview mein kya bolna hai

- Requirements + CAP: pehle bolo kaunsa CP ya AP, phir *"partition inevitable hai"* wali line
- Partitioning: **consistent hashing + virtual nodes** (capacity ke proportional)
- Replication: **N = 3**, ring par clockwise pehli N nodes, replicas alag DCs mein
- Quorum: **W + R > N** for strong consistency, typical **N=3, W=R=2**; read-heavy to R=1
- Failures: gossip (2 sources) · sloppy quorum + hinted handoff (temporary) · Merkle tree (permanent)
- Read/Write path: commit log → memory → SSTable; read = cache → Bloom Filter → SSTable
- Inconsistency: vector clock se detect, app logic se resolve
