# A Framework for System Design Interviews — Hinglish mein

"Design karo Twitter jaisa kuch" — 45 minute, koi clear requirements nahi, aur beech mein interviewer kuch bhi pooch sakta hai. System design interview technically test nahi karta, **ambiguity handle karne ka tareeka** test karta hai. Isliye ek fixed 4-step framework chahiye, jisse tum kabhi blank na pado.

## 1. Interview ka asli khel kya hai

Ye interview evaluate karta hai: technical depth, communication (sochna bolte jao), collaboration (interviewer ko teammate maano), aur requirements ko handle karna. Sabse badi galti: question sunte hi drawing shuru kar dena. **Pehle samjho, phir banao.**

## 2. Step 1 — Problem samjho, scope set karo (3–10 min)

Jaldi se clarifying questions maaro, jab tak scope clear na ho jaye:
- Sabse important features kaunse hain?
- System ko kitne scale par handle karna hai?
- Web, mobile, ya dono?
- Koi existing technology ya constraint hai?

Example: *"Design a news feed system"* — to poocho: mobile app ya web? Ek user ke kitne friends? Feed mein images/videos bhi hain? Feed reverse chronological order mein sorted hai?

Aur haan — **assumptions likh do** whiteboard par. Baad mein wapas dekhoge, interviewer ko bhi tera discipline dikhega.

> 💡 **Yaad rakh:** Har question ka answer nahi chahiye interviewer ko — *sahi question* poochna hi yahan score karta hai. 2–3 sharp questions = "ye sochta kaise hai" wala first impression.

## 3. Step 2 — High-level design banao, buy-in lo (10–15 min)

Box diagram banao: clients, APIs, databases, caches, CDN — key components ke naam, arrows ke saath. Do cheezein is step mein:
- **Back-of-the-envelope calculation** karke check karo ki design diye hue scale par khada hota hai ya nahi (QPS, storage).
- **Use cases walk through karo** — edge cases pakdo, assumptions validate karo.

News feed ko do flows mein todo: (1) **Feed publishing flow** — post DB mein jaaye aur friends ke feeds mein populate ho, (2) **Feed retrieval flow** — friends ke posts ko reverse chronological order mein aggregate karke dikhana.

Interviewer ko saath lo: *"Ye approach theek lag rahi hai ya publish flow par rukna chahte ho?"* — usse teammate banao, audience nahi.

## 4. Step 3 — Deep dive (10–25 min)

Ye interview ka core hai. Har problem ke **critical components** alag hote hain — wahi pakdo:
- URL shortener → **hash function design** par focus
- Chat system → **latency reduction** + online/offline status
- News feed → publishing aur retrieval flow ka balance

Saath mein **bottlenecks identify karo** aur unke solutions bolo. Par dhyan: over-engineering mat karo — zaroorat se zyada deep dive bhi utni hi kharab hai jitna shallow rehna. Depth *problem ke relevant hisse* par dikhao.

## 5. Step 4 — Wrap-up (3–5 min)

Bina wrap-up ke interview adhoora. Is step mein:
- **Bottlenecks batao** jo abhi bhi baaki hain + unke scaling strategies.
- **Design ka recap** — major decisions aur unke trade-offs ek line mein.
- **Enhancements propose karo:** *"1 million se 10 million users par kya badlega?"*, *"Server down ya network issue ho to error handling kaise?"*

Ye last 3 minute hain jo candidate ko "senior" wala feel dete hain — kyunki scaling aur failure ke baare mein soch raha hai.

> ⚠️ **Yaad rakh:** Interviewer bole "time khatam ho raha hai" tab mat sunna — Step 4 ko apne aap schedule karo. Agar 40 min par deep dive mein ho, to wrap-up ke liye alarm laga lo.

## 6. Dos aur Don'ts

**Karo:**
- Shuru mein questions poocho, ambiguities clear karo.
- Apna thought process bolte jao — chup reh kar kaam nahi chalega.
- Interviewer ke saath **iterate** karo, feedback lo, design sudharo.
- Alternative approaches suggest karo — flexibility dikhao.
- Critical components par focus karo, sab kuch barabar mat baanto.

**Mat karo:**
- ❌ Requirements samjhe bina solution — premature design.
- ❌ Chup baithna — silence interview ka sabse bada killer hai.
- ❌ Over-engineering — practical, scalable solution pehle.

## 7. 45 minutes ka time plan

| Step | Time |
|------|------|
| Problem samajhna + scope | 3–10 min |
| High-level design + buy-in | 10–15 min |
| Deep dive | 10–25 min |
| Wrap-up | 3–5 min |

Deep dive mein sabse zyada time jaata hai — yahi hai jahan tera asli kaam dikhta hai. Par agar 15 minute par abhi bhi Step 1 mein ho, to red flag hai: jaldi high-level design par jao.

## 8. Interview mein kya bolna hai

- Shuru mein seedhe solution mat do: *"Pehle 3 sawaal pooch loon — scope clear ho jaye."*
- High-level ke baad ek line: *"Box diagram mein clients → API → cache → DB rakha hai; ab QPS calculate karke check kar loon?"*
- Deep dive mein priority bolo: *"Chat ke liye sabse critical latency hai, isliye websocket layer par focus karunga."*
- Over-engineering se bachna: *"Abhi multi-region replication nahi chahiye — single region, phir 10M par revisit."*
- Wrap-up mein trade-off bolo: *"Fan-out on write fast reads deta hai, par celebrity accounts par heavy — unke liye hybrid."*
- Hamesha interviewer ko loop mein rakho: *"Yahan do options hain — X ka trade-off ye, Y ka wo. Kaun sa jaaye?"*
