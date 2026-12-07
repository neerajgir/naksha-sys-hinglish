# Notification System — Hinglish mein

OTP, flash-sale alert, "tumhara order ship ho gaya" — ye sab ek hi system se aate hain: notification system. Iska kaam hai millions of notifications (push, SMS, email) user tak bina data loss aur bina duplicate ke pahunchana. Is chapter ke baad tumhe APNS/FCM se lekar message queue, dedup aur retry tak ka poora scene samajh aa jayega.

## 1. Requirements — kya chahiye?

- **3 channels:** push notifications (mobile/desktop), SMS, email.
- **Scale:** push **10 million/day**, SMS **1 million/day**, email **5 million/day** — total **16 million/day**.
- **Delivery:** soft real-time — minutes mein chalega, seconds ki guarantee nahi; delay minimum rakhna hai.
- **Platforms:** iOS, Android, desktop.
- **Triggers:** client app se (jaise "order placed" event) ya server pe scheduled (cron job — jaise monthly billing reminder).
- **Opt-out:** user channel disable kar de to wo channel chhod ke baaki bhejo.

Simple math: 16M ÷ 86,400 sec ≈ **185 notifications/sec** steady state, peak (sale, match) par 10x ≈ 1,850/sec. Isi number se pata chalta hai ki seedha synchronous send nahi chalega — queue chahiye.

> 💡 **Yaad rakh:** Interview mein scale pehle bolo — *16M/day ≈ 185/s average, 10x peak.* Ye ek line interviewer ko bata deti hai ki tum estimation samajhte ho.

## 2. Contact info kahan se aati hai?

Notification bhejne ke liye address chahiye: device token (push), phone number (SMS), email. Ye sab app install ya signup ke time collect hote hain aur DB mein store hote hain:

- **Device tokens table** — push ke liye (har device ka alag token)
- **User table** — email aur phone number

Bina is data ke trigger service chahe kitni bhi baar bole, notification kahin jaayegi hi nahi.

## 3. High-level design: ek notification ka safar

1. **Trigger service** — jo cheez notification trigger kare: micro-service, cron job, ya distributed system (billing reminder, shipping update).
2. **Notification server** — trigger services iski API call karti hai. Ye basic validation karta hai (email sahi hai ya nahi, phone valid hai) aur notification render karne ke liye data cache/DB se fetch karta hai.
3. **Third-party delivery** — actual kaam yahan hota hai:
   - iOS push → **APNS** (Apple Push Notification Service)
   - Android push → **FCM** (Firebase Cloud Messaging)
   - SMS → Twilio / Nexmo
   - Email → SendGrid / Mailchimp

## 4. Pehla design kyun tootta hai?

Initial design mein sab kuch ek hi notification server ke andar tha — sending logic, DB, cache. Teen problems:

- **SPOF (Single Point of Failure):** wo ek server gaya to poora notification system gaya.
- **Scaling:** DB, cache aur processing ko independently scale nahi kar paate.
- **Performance bottleneck:** sending heavy hai, server khud hi dhaans jata hai.

**Improved design** mein kya badla:

- DB aur cache ko notification server ke bahar nikal do.
- **Horizontal scaling** — ek nahi, bahut saare notification servers load balancer ke peeche.
- **Message queue** beech mein daalo — spike aaye to queue buffer ka kaam karti hai.
- **Workers** queue se events pull karke third-party services ko bhejte hain.

> ⚠️ **Yaad rakh:** *"Queue kyun?"* ka answer — *spike buffer + decoupling.* Flash sale par 5 lakh notifications 1 minute mein — seedha send karte to third-party timeout maar deti; queue ko 10 minute mein bhejne do.

## 5. Reliability: data loss aur duplicate kaise rokein?

**Data loss rokna:** har notification event ko ek **notification log database** mein persist karo aur **retry mechanism** lagao. Third-party service down thi to event queue mein wapas chala jayega — DB wali row abhi bhi hai, to data loss nahi hua.

**Deduplication:** event aane par pehle **event ID** check karo. Wo ID pehle dekhi ja chuki hai to event discard, warna send. Service ka retry dobara trigger kare ya user button 2 baar dabaye — duplicate notification kabhi nahi jayegi.

## 6. Baaki zaroori components

- **Notification templates:** preformatted templates — har baar editing nahi, format consistent.
- **Notification settings table:** user ka opt-in/opt-out per channel. Send se pehle ye check mandatory.
- **Rate limiting:** user ko 1 ghante mein 50 notifications mat bhejo — product spam ban jayega.
- **Monitoring queues:** queue depth track karo — badh rahi hai to workers dynamically scale karo.
- **Event tracking:** open rate, click rate, engagement — ye product ke core metrics hain.
- **Security:** push APIs ko **AppKey + AppSecret** se authenticate karo.

## 7. Final flow — 5 step

1. Trigger service notification API call karti hai.
2. Notification server validate karta hai, metadata cache/DB se fetch karta hai.
3. Notification event **message queue** mein jaata hai.
4. Worker queue se event nikal kar third-party service ko bhejta hai.
5. Third-party (APNS/FCM/Twilio/SendGrid) user tak deliver karti hai.

> 📊 *Flow ke diagrams `lesson.md` mein hain — "Improved Design" aur "Notification Flow" sections dekhna.*

## Interview mein kya bolna hai

- Requirements: 3 channels, 16M/day scale, soft real-time, opt-out support
- Architecture: notification server (validation) → **message queue** (buffer) → workers → third-party (APNS, FCM, Twilio, SendGrid)
- Pehla design SPOF tha — horizontal scaling + queue se fix hua
- Reliability: notification log DB + retry; duplicates ke liye **event ID dedup**
- User controls: settings table (opt-out), rate limiting, templates
- Monitoring: queue depth (workers scale karo), open/click rate (event tracking)
- Security: AppKey + AppSecret authentication
