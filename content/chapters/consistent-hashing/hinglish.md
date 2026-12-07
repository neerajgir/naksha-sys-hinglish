# Design Consistent Hashing — Hinglish mein

Cache ya database badhao (server add/remove), aur pura data hi dobara baantna pade — ye dard hai rehashing ka. Consistent hashing wahi trick hai jo guarantee deti hai: *server count badle to sirf ek **fraction** of keys move honge, baaki jagah par sab kuch jaisa tha waisa hi rahega.* Cassandra, DynamoDB, Discord — sab isi par khade hain.

## 1. Rehashing problem — purana tareeka kyun tootta hai

Traditional tareeka: `serverIndex = hash(key) % N` — key ka hash, N servers se modulo, mil gaya server.

Pool fixed ho to ye perfect chalta hai. Par problem tab jab N badle:
- **Server hata diya:** `hash % 4` se `hash % 3` — zyada-tar keys (lagbhag **80%**) alag server par shift ho jayengi. Cache miss ki bauchhar, aur naye server par overloading.
- **Server add kar diya:** `hash % 4` se `hash % 5` — faltu redistribution, jo bilkul zaroori nahi thi.

> 💡 **Yaad rakh:** Interview mein problem statement ek line mein bolo — *"Modulo N mein N change hote hi almost every key rehash hoti hai; consistent hashing mein sirf affected range hoti hai."*

## 2. Ring — consistent hashing ka basic idea

**Hash space ko ek continuous ring** maano: values `0` se `2^160 − 1` tak (jaise SHA-1 hash use karo), aur dono ends ko mila do → circle ban gaya.

Ab is ring par cheezein aise baithti hain:
1. **Servers** ko bhi usi hash function se map karo (server IP ya naam ka hash) → har server ring par ek jagah baith gaya.
2. **Key** ka hash nikaalo, ring par us point se **clockwise** chalo jab tak pehla server na mil jaye — wahi us key ka server hai.

Dekhne mein simple hai, par isi se deletion/addition ka miracle hota hai.

## 3. Add aur remove — sirf nearby keys hilte hain

**Naya server add hua (jaise s4):** affected range = naya server aur uske predecessor (anti-clockwise par pehla purana server, jaise s3) ke beech. Sirf s3–s4 wali range ki keys s4 par shift hongi — **fraction of keys**, baaki 99% untouched.

**Server remove hua (jaise s1):** affected range = hataaye gaye node aur uske predecessor ke beech. Keys s0–s1 ki doosre (next clockwise) server par chali jaati hain.

Example: 100 keys, 3 servers — ek naya server aaya to ~25 keys (ek portion) move hongi, 75 wahi rahenge. Compare: modulo N mein lagbhag 80 keys shift hoti.

## 4. Basic ring ki do problems

Do issues hain jo basic approach mein dikhte hain:
1. **Uneven partition sizes:** 3 servers hon to unke ranges alag-alag size ke ho sakte hain — ek server ke paas 50% ring, doosre ke paas 10%.
2. **Non-uniform key distribution:** ring par jagah ke hisaab se kuch servers ko keys bahut zyada, kuch ko bahut kam mil sakti hain — hotspot ban gaya.

## 5. Virtual nodes — asli game yahan hai

Fix: **har server ko ring par ek nahi, bahut saari virtual nodes do.** Jaise `server1#0`, `server1#1`, … `server1#99` — sab uniformly ring par bikhre hue.

Jitne zyada virtual nodes, utni behtar balance — kyunki **standard deviation chhoti** hoti jaati hai. Practically: 3 physical servers × 100 virtual nodes = ring par 300 points, kisi bhi region ka size lagbhag barabar.

Ye uneven partition size aur non-uniform distribution dono ko solve karta hai: har physical server ki presence ring par poora phail jaati hai.

> ⚠️ **Yaad rakh:** "Virtual nodes kyun?" ka answer do line — *(1) key distribution balance karta hai, standard deviation kam hoti hai; (2) heterogeneous hardware par bhi heavy server ko zyada virtual nodes de sakte ho.* Ye line interviewer sunna chahta hai.

## 6. Benefits — kyun use karein

- **Minimized redistribution:** sirf fraction of keys dobara assign hote hain — cache pura nahi tootta.
- **Scalability:** horizontal scaling smoothly chalti hai, nodes aate-jaate rahein.
- **Hotspots kam:** balanced distribution se kisi ek server par overload ka dar kam.

Real-world: **Amazon DynamoDB, Apache Cassandra, Discord, Akamai CDN, Maglev Load Balancer** — ye sab consistent hashing use karte hain. Agar interviewer pooche "kahan laga hai?" to naam yahi do.

## 7. Ek walk-through (interview whiteboard version)

Ring banao → 3 servers S1, S2, S3 place karo → `user:42` ka hash nikalo → clockwise S2 mila → done. Ab interviewer bole "S3 hatao" → sirf S3–predecessor range ki keys S3 ke baad wale node par shift. Ab bole "S4 add karo" → sirf apna chhota sa slice lega. Ye 60-second demo hi tera strongest point hai — math nahi, *behaviour* dikh raha hai.

## 8. Interview mein kya bolna hai

- Problem pehle: *"Modulo N par N change = most keys redistribute → 80% cache miss."*
- Solution: *"Ring: 0 se 2^160−1, servers aur keys dono hash se baithte hain, key = clockwise pehla server."*
- Guarantee: *"Add/remove par sirf affected range (node se predecessor tak) move hoti hai — ~1/N fraction."*
- Problems: *"Uneven partition + non-uniform distribution → fix: virtual nodes, jisse standard deviation kam hota hai."*
- Scale numbers bolo: *"100 virtual nodes per server se balance kaafi behtar ho jata hai."*
- Real-world names: DynamoDB, Cassandra, Discord, Akamai, Maglev — credibility ke liye.
