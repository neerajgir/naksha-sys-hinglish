# Design Google Drive — Hinglish mein

Ek file ko 3 device par rakhna, kisi ko share karna, purani revision wapas laana — aur bilkul zero data loss. Google Drive ka design isi paradox par chalta hai: **10 GB ka file 1 second mein sync ho, aur byte-level kabhi galat na ho.** Is chapter mein blocks, delta sync, conflict resolution aur notification service ka poora scene hai.

## 1. Requirements — kya chahiye

- **Functional:** upload/download, multi-device sync, file revisions, sharing with permissions, edits/deletes/shares par notifications
- **Non-functional:** reliability (data loss unacceptable), fast sync, bandwidth efficiency, scalability, high availability

> 💡 **Yaad rakh:** Interview mein priority order bolo — *reliability > sync speed > bandwidth > scale.* Drive mein ek bhi lost write = product ka bharosa khatam.

## 2. Numbers (lesson ke assumptions)

- **10 million DAU**, har user ko **10 GB free** space
- Max file size **10 GB**, average upload **500 KB**
- Upload frequency: **2 files/day per user**
- Nayi storage: 10M × 2 × 500 KB = **10 TB/day**
- Total library: **500 PB**

## 3. APIs

1. **Upload** — do tarike: *simple upload* (chhoti files), *resumable upload* — pehle request karke resumable URL lo, data bhejo, beech mein toot jaye toh **wahi offset se resume**.
2. **Download** — `GET /files/download`
3. **Revisions** — `GET /files/list_revisions`

Resumable upload ka funda: 10 GB file poori connection par nahi — chunks mein bhejo, har chunk ka offset track karo.

## 4. Single server se distributed tak

Shuruwat simple: ek web server + `drive/` root directory + har user ka **namespace** folder (namespace + relative path = unique file ID). Par 10M DAU par ye toot jata hai, isliye:

- **Sharding** `user_id` ke basis par
- **Amazon S3** file blocks ke liye (scalable + cross-region replication)
- **Load balancer** web servers ke beech
- **Metadata DB replication** (shard + replicas) availability ke liye

## 5. Blocks — 4 MB ka tukda, hash ka stamp

Block servers file ko **4 MB blocks** mein kaat-te hain aur har block ko ek **unique hash** dete hain. Reconstruction = blocks ko sahi order mein jodna.

- 10 GB file = 10240 ÷ 4 = **2,560 blocks**
- Average 500 KB file = **1 block** (4 MB se chhoti)
- Yahi hash **deduplication** ka kaam karta hai — same content dobara store nahi

> 📊 *Diagram `lesson.md` mein hai — "Improved design" aur "Delta Sync" sections dekhna.*

## 6. Upload flow (3 steps)

1. **File upload:** client file ko block servers par bhejta hai; block server har block ko **compress + encrypt** karke S3 mein store karta hai
2. **Metadata upload:** client metadata API server par bhejta hai — DB mein status `pending`
3. **Completion:** S3 callback aata hai → status `uploaded` → notification service relevant users ko bata deti hai

Do streams parallel chalte hain: blob ka raasta (blocks → S3) aur metadata ka raasta (API → DB).

## 7. Sync aur conflict

**Delta sync:** poora file kabhi mat bhejo — sirf **modified blocks** transfer karo. 2,560 blocks mein sirf 3 badle = 24 MB vs 10 GB. Compression file type ke hisaab se.

**Conflict** tab jab do users ek hi file par ek saath likhein: system **first processed version ko winner** banata hai, doosre ko sync conflict dikhta hai — uske paas **dono copies** hoti hain (local + server wali), wo merge kare ya override kare, uska choice.

> ⚠️ **Yaad rakh:** Conflict ka answer interview mein ye hai — *first-write-wins nahi, first-processed-wins + dono copies dikhao.* Data silently mat giraao, user ko decision do.

## 8. Download flow + notification

File kahin aur change hui — client ko kaise pata chale?

- Client **online** hai → notification service (long polling) turant inform karti hai
- Client **offline** hai → change cache mein save rehti hai, wapas online hote hi pull kar leta hai (offline backup queue)

Phir: metadata API se fetch → updated blocks download → file reconstruct.

## 9. Storage optimization

1. **De-duplication:** account level par hash-based comparison — duplicate blocks hata do
2. **Versioning strategy:** revisions ki count cap karo; frequently edited files ki recent versions priority par
3. **Cold storage:** rarely accessed files → cheaper storage (Amazon S3 Glacier)

## 10. Failure handling

- **Load balancer fail** → secondary active
- **Block server fail** → pending tasks doosre servers par reassign
- **Metadata DB fail** → slave ko master banao, traffic replicas par
- **Cloud storage fail** → cross-region replication se file wapas lao
- **Notification service fail** → clients alternative servers par reconnect

## Interview mein kya bolna hai

- Requirements: reliability first; 10M DAU, 10GB max file, 500KB avg, 10TB/day new storage, 500PB total
- Files ko **4 MB blocks + hash** mein kaato — parallel upload, partial retry, aur dedup teeno milte hain
- Upload: blocks → compress/encrypt → S3 (parallel metadata `pending`), S3 callback se `uploaded` + notify
- Sync = **delta sync** (sirf changed blocks) + conflict = first-processed wins, dono copies merge/override ke liye
- Notifications: **pub/sub + long polling**; offline client ke liye backup queue se pull
- Failure: LB secondary, DB slave→master promotion, cross-region replication, block tasks reassign
