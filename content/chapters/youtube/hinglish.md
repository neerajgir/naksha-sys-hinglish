# Design YouTube — Hinglish mein

2 billion monthly active users, har din 5 billion videos, aur mobile internet ka 37% traffic sirf YouTube se aata hai. Ek aisa system jahan 500 MB ka upload seconds mein chew ho jaye, stream kabhi buffer na ho, aur infra bill bhi phat na jaye — isi ka naam hai Design YouTube. Is chapter mein hum upload se CDN tak ka poora safar dekhenge.

## 1. Scope aur pehla math

Feature list chhoti hai: **video upload** karo aur **video watch** karo — quality change, likes, comments sab isi ke upar baithe hain. Par numbers bade hain (lesson ke assumptions):

- DAU: **5 million**
- Average video size: **300 MB**, max upload **1 GB**
- Nayi storage: 5M users × 5 videos × 300 MB = **150 TB/day**
- CDN bill: 5M × 5 × 0.3 GB × $0.02 = **$150,000/day** (Amazon CloudFront rate)

> 💡 **Yaad rakh:** Interview mein ye 2-line calc ratt lo — *150 TB/day storage + $150k/day CDN.* Do number hi bata dete hain ki tum scale samajh gaye ho.

## 2. High-level design — 7 components

1. **Client** — phone, browser, smart TV
2. **CDN** — videos yahin store aur stream hote hain
3. **API servers** — streaming chhod ke har interaction (upload, metadata update)
4. **Metadata DB** — title, description, size, status
5. **Original storage** — uploaded raw video ka blob storage
6. **Transcoding servers** — ek video se bahut saare renditions
7. **Transcoded storage** — ready-to-serve encoded videos

Rule yaad rakho: **streaming API server se nahi jaati — seedha CDN edge se.** API sirf control plane hai, data plane CDN hai.

## 3. Upload flow — do kaam parallel

Client do cheezein ek saath bhejta hai: (1) video file → original storage, (2) metadata request → API server. Video storage mein pahunchte hi transcoding shuru ho jaati hai.

Transcoding complete hone par **do cheezein parallel chalti hain**:

- **[3a]** transcoded videos → transcoded storage → CDN par distribute
- **[3b]** completion queue mein event → handlers metadata status update karte hain + user ko notify karte hain

> 📊 *Diagram `lesson.md` mein hai — "Video Uploading Flow" section dekhna.*

## 4. Streaming flow

Playback seedha **CDN edge servers** se hoti hai taaki latency minimum rahe. Protocols: **MPEG-DASH, Apple HLS, Adobe HDS** — har protocol alag encoding aur player support karta hai. "Quality change" ka matlab hai client doosre encoding stream par switch ho gaya — isliye transcoding ke multiple renditions zaroori hain.

## 5. Transcoding kyun? (teen wajah)

1. **Storage bachana:** raw video bahut mota hai — compress karke size aadha ya usse bhi kam, 150 TB/day ka bill yahin se aadha hota hai.
2. **Compatibility:** har device/browser ka codec support alag (H.264 vs VP9), container alag (MP4, AVI).
3. **Adaptive quality:** kharab network par chhoti quality, fast par 1080p — client ko choices chahiye.

## 6. DAG model — asli khel yahan hai

Transcoding linear pipeline nahi hai — ek **Directed Acyclic Graph** hai. Original video sabse pehle **video, audio, metadata** mein split hota hai, phir:

- Video encodings: 1080p / 720p / 480p × codec × bitrate — sab **parallel**
- Thumbnail: user upload kare ya system auto-generate kare
- Watermark: identifying information wali image overlay
- Packaging: sabko jod ke final output

DAG isliye kyunki thumbnail ko encode ka wait nahi karna — independent tasks ek saath chal sakte hain, yahi iska fayda hai.

## 7. Transcoding architecture — paanch pawns

1. **Preprocessor:** video ko **GOP (Group of Pictures)** alignment par split karta hai, config files se DAG banata hai, aur GOPs + metadata temporary storage mein save karta hai — encode fail ho toh retry isi data se ho.
2. **DAG Scheduler:** graph ko **stages** mein todo — Stage 1: video/audio/metadata split; Stage 2: video encoding + thumbnail (parallel).
3. **Resource Manager:** 3 queues rakhta hai — **task queue** (pending tasks), **worker queue** (workers ka utilisation), **running queue** — aur ek task scheduler jo optimal task-worker pair chunta hai.
4. **Task Workers:** asli transcoding aur baaki operations karte hain.
5. **Temporary Storage** (retry ke liye) → final **Output** (transcoded videos).

## 8. Optimizations — speed, safety, cost

- **Speed:** video ko chunks mein todo → parallel aur resumable upload; CDN ko hi upload hub banao (distributed upload centers); modules ko message queue se decouple karo.
- **Safety:** **pre-signed URLs** — sirf authorized client upload kar sake; DRM (**Apple FairPlay, Google Widevine**); AES encryption; watermarking.
- **Cost:** CDN par sirf popular videos, rare videos origin se on-demand encode; region ke hisaab se distribution; custom CDN + ISP partnership.

> ⚠️ **Yaad rakh:** "$150k/day CDN bill" ka counter-measure ye teeno hain — *popular-on-CDN, on-demand encode, regionalization.* Interview ka cost section yahi bolna hai.

## 9. Error handling

- **Recoverable errors:** upload fail, transcoding fail, resource allocation fail → **retry** (temporary storage se data leke).
- **Non-recoverable errors:** malformed/corrupt video → processing rok ke error code return. Retry mat karo, bekar CPU kha jayega.

## Interview mein kya bolna hai

- Scope: 2 core jobs (upload + watch); numbers — 5M DAU, 300 MB avg video, 150 TB/day storage, $150k/day CDN
- Architecture: CDN store + stream karta hai, API servers sirf control plane, original vs transcoded storage alag-alag
- Upload: blob aur metadata parallel mein jaate hain; transcoding complete → CDN distribution aur completion queue (metadata + notify) parallel mein
- Transcoding: DAG model — split → parallel encodings/thumbnail/watermark; scheduler stages banata hai, resource manager 3 queues se workers allocate karta hai
- Streaming: CDN edge + DASH/HLS jaise adaptive bitrate protocols; quality change = naye encoding stream par switch
- Safety + cost: pre-signed URLs aur DRM se protection; popular-on-CDN, on-demand encode aur regionalization se bill control
