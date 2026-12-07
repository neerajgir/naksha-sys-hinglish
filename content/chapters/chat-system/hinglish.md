# Chat System — Hinglish mein

WhatsApp jaisa app banana: 1-on-1 chat, 100 member tak group, online ka green dot, multiple devices, aur history hamesha ke liye safe. Scale hai **50 million DAU**. Is chapter ke baad tumhe WebSocket, message sequencing, multi-device sync aur heartbeat presence ka poora logic samajh aa jayega.

## 1. Requirements — kya chahiye?

- 1-on-1 chat + **group chat (max 100 members)**
- Text messages, **1,00,000 characters** tak
- Online/offline indicators
- Multiple devices — phone aur laptop dono simultaneously
- Push notifications (offline user ko pata chale)
- Scale: **50 million DAU**
- Storage: **permanent chat history** — messages delete nahi hote

## 2. Protocol: polling se WebSocket tak

Receiver side ke teen tareeke the, teeno compare karo:

1. **Polling:** client har 2–5 second mein puchta hai "kuch naya hai?" — 99% requests ka jawab "nahi". Wasted bandwidth.
2. **Long polling:** connection khuli rakho jab tak message na aaye. Better, par inactive user ke liye connection bhi khali baithi rehti hai.
3. **WebSocket:** **bidirectional persistent connection** — dono taraf se message aate-jate hain bina baar-baar handshake ke. **Chat ke liye yahi choose hua** (`ws` protocol).

Send side HTTP (persistent connection) bhi chala, par receive WebSocket se — dono taraf real-time chahiye tha.

> 💡 **Yaad rakh:** Interview mein ek line — *"Polling wasteful hai, long polling idle connections khaati hai, WebSocket ek persistent bidirectional pipe hai — real-time chat ka default."*

## 3. Components

- **Stateless services:** signup, login, profile management — **service discovery** ke saath jo best chat server recommend kare.
- **Stateful services:** **chat servers** — in par WebSocket connections live hain; message delivery aur sync yahi karte hain.
- **Presence servers:** online/offline status manage karte hain.
- **API servers:** login, signup, profile change — baaki sab.
- **Notification servers:** push notifications (Notification System chapter wala flow).
- **Key-value store:** chat history.

KV store kyun — 4 reasons jo ratt ke jaana: (1) **horizontal scaling** aasan, (2) bahut **low latency**, (3) relational DB **long tail of data** theek se nahi handle karti — index bada hone par random access mehnga, (4) Messenger aur Discord jaise proven chat apps isi use karte hain.

## 4. Data model: message ID hi sequence hai

- Primary key = **message ID** — yahi decide karta hai message ka order.
- Group chat: composite primary key **(channel_id, message_id)**.
- IDs ke liye do options:
  - **Global:** Snowflake jaisa 64-bit sequence generator — poore system mein unique.
  - **Local (better):** har channel ka apna sequence generator. Unique sirf us channel ke andar chahiye, kyunki sequence sirf us channel ke andar matter karti hai — global coordinator ki headache nahi.

## 5. Messaging flows

**One-on-one chat:**

1. User A message bhejta hai Chat Server 1 ko.
2. Server 1 **unique message ID** assign karta hai aur message KV store mein likhta hai.
3. User B online hai to message **Chat Server 2** (B ka persistent WebSocket) par forward hota hai.
4. B offline hai to **push notification** chali jati hai.

**Group chat:** har recipient ke **inbox** (message sync queue) mein message ki copy. Sync simple ho jaati hai — recipient ko sab senders ke messages ek jagah mil jate hain — par 100 members = **100 copies per message**, isliye bade groups mehnge hain.

> ⚠️ **Yaad rakh:** Group = per-member inbox copies — simple sync ka ye hi price hai. Interview mein zaroor bolo: *100 members par 100 writes, bade groups par yahi toot-ta hai.*

## 6. Multi-device sync — cur_max_message_id

Har device apne paas **`cur_max_message_id`** rakhta hai — us device par abhi tak kaunsa message pahunch gaya. Naya message tabhi count hoga jab **dono conditions** true hon:

1. recipient ID = currently logged-in user ID, **aur**
2. KV store wali message ID > `cur_max_message_id`

Bas, naye messages sync karo aur cursor aage badhao — purana dobara load nahi hoga, kuch chhootta bhi nahi.

> ⚠️ **Yaad rakh:** *recipient match + id > cursor* — ye do conditions ka interview ka favourite sawaal hai. Ek line mein bol dena.

## 7. Presence: heartbeat + fanout

- **Heartbeat:** client periodic heartbeat presence server ko bhejta hai. Threshold (e.g. **30 second**) tak koi heartbeat nahi aayi → user **offline** mark.
- **Fanout model (pub-sub):** har friend pair ka apna channel — User A online hua to events **A-B, A-C, A-D** channels pe publish hote hain, aur B, C, D (jo in channels ko subscribe karte hain) update paate hain. Chhote friend groups ke liye effective.

## 8. Service discovery

Client ko best chat server chahiye — **Apache Zookeeper** server allocate karta hai **geographical location** aur **server capacity** deh kar. Latency minimum, load barabar. Server failure ho to service discovery naya server de dega.

## 9. Scaling aur aage ka

- Horizontal scaling, load balancing, caching.
- Error handling: delivery failures ke liye **retry + queue**, server failure par naya server.
- Future extensions: media support (photos/videos — compression + cloud storage), **end-to-end encryption**, client-side caching, geographic cache networks for better load times.

## Interview mein kya bolna hai

- Protocol: **WebSocket** — persistent + bidirectional; polling/long polling kyun nahi (1 line)
- Architecture: stateless (auth/profile) + **stateful chat servers** (WS connections) + presence + notification + **KV store**
- KV store for history: scaling, latency, long tail, Messenger/Discord precedent
- Ordering: **message ID = sequence**; local per-channel generator kaafi (global Snowflake bhi chalega)
- Multi-device: `cur_max_message_id` cursor — recipient match + id > cursor
- Group: per-member inbox copies — simple sync, but expensive for large groups
- Presence: heartbeat threshold 30s + pub-sub channel per friend pair
- Service discovery: Zookeeper, geo + capacity based
