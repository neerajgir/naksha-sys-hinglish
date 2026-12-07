# Design a Distributed Message Queue — Hinglish mein

Message queue ek **post office** hai: producer chitthi daalta hai, queue sambhaalti hai, consumer nikalta hai. Dono ek doosre ko jaante bhi nahi — bas queue ko jaante hain. Isi decoupling se dono independently scale hote hain. Kafka, RabbitMQ, Pulsar — sab isi family ke hain.

## 1. Kyun queue? — 4 fayde

- **Decoupling:** producer/consumer alag-alag deploy ho sakte hain, ek ka interface badla to doosra nahi toota.
- **Scalability:** producer 10x badha? consumer bhi 10x kar do. Traffic spike queue mein buffer ho jata hai.
- **Availability:** consumer down hai? Messages queue mein baithi rahengi, producer ko farq nahi.
- **Performance:** producer ko consumer ka wait nahi karna — message daala aur aage badh gaya.

> 💡 **Yaad rakh:** Ye chapter traditional MQ se thoda zyada banwata hai — **retention + replay + ordering**. Traditional MQ message consume hone par delete kar deti hai; hum 2 hafte rakhenge aur dobara padhne denge.

## 2. Requirements — clarify karo pehle

- Message text hai, size **few KBs**.
- Message **repeatedly consume** ho sakta hai (multiple consumers padh sakte hain).
- **Ordering** preserve ho — same producer ke messages same order mein.
- **Retention 2 hafte**.
- **Delivery semantics configurable:** at-most-once / at-least-once / exactly-once.
- **High throughput** (log aggregation jaisa) bhi aur **low latency** bhi — use-case ke hisaab se.
- Persistent + durable — disk par likho, nodes ke beech replicate karo.

## 3. Core building blocks

**Producer / Consumer / Queue** — producer queue ko message bhejta hai, consumer subscribe karke padhta hai. Dono client hain, queue server.

**Do messaging models:**
- **Point-to-point:** ek message **exactly ek consumer** padhta hai; acknowledge hote hi queue se hatta. (Traditional)
- **Pub-sub:** message ek **topic** mein jaata hai, topic ke saare subscribers use paate hain. (Event streaming)

**Topic → Partitions:** ek topic ka data bada ho jaye to use **partitions** mein baant do (sharding). Partitions ko host karne wale servers **brokers** hain. Har partition apni FIFO queue hai — **order partition ke andar** preserve hota hai, poore topic mein nahi.

**Offset:** partition ke andar message ki position. Message `(topic, partition, offset)` se uniquely milta hai.

**Partition key:** `hash(key) % numPartitions`. Ek user ke saare messages same partition mein daalne ke liye `user_id` key use karo — tab us user ka order guaranteed.

**Consumer group:** ek topic ko padhne wale consumers ka group. Group ke andar har partition **exactly ek consumer** ko assigned hota hai. Isliye group mein consumers ki sankhya partitions se zyada nahi ho sakti. Fayda: parallelism se throughput badhta hai, par ordering bachi rehti hai.

**Group ka apna offset:** har consumer group apna offset maintain karta hai — isliye do groups alag-alag speed se padh sakte hain (jaise real-time alerting aur nightly analytics).

## 4. High-level architecture

- **Clients** — producer (topic par push) + consumer group (topic se pull)
- **Brokers** — partitions host karte hain (partition = ek topic ke messages ka subset)
- **Data storage** — messages disk par
- **State storage** — consumer groups ke offsets
- **Metadata storage** — topic config, partitions, replication info
- **Coordination service** (ZooKeeper/etcd jaisa) — kaun broker zinda hai (service discovery), kaun leader hai (leader election / partition assignment)

## 5. Disk storage ka design — asli engineering yahan hai

Message ka access pattern hai: **write-heavy + read-heavy, koi update/delete nahi, sequential access.**

Isliye **write-ahead log (WAL)** use karo — sirf append karne wali plain file. Partition ko chhote **segments** mein todo, warna file bahut badi ho jayegi. Purane segments **read-only**, naye writes sirf **latest** segment mein jaate hain.

> ⚠️ **Yaad rakh:** "HDD slow hota hai" ek misconception hai — **random access** slow hai. Sequential access par HDD MBs/sec deta hai, aur OS ka page cache bhi free mein milta hai. Interview mein ye line bol do, interviewer khush ho jayega.

**Batching** — chhoti I/O throughput ki dushman hai. Producer messages ko batch karke bheje, broker ek filename par ek saath likhe.

**Message immutable** — ek baar likha gaya message badalta nahi, isliye copies bachti hain aur consumers safely padh sakte hain.

**Message structure:** key (partition decide karta hai — duplicate/missing allowed), value (payload), topic, partition, offset, timestamp, size, CRC (integrity checksum).

## 6. Replication aur failure handling

- Har partition ka ek **leader** broker aur kai **followers**. Writes leader par, followers se replicate.
- **Replication factor 3** typical hai — ek node gira to data safe.
- Leader fail hua → coordination service follower ko leader bana deta hai.
- **Acks configurable** — durability vs latency ka trade-off: `acks=0` (fast, lose risk), `acks=1` (leader ne likha), `acks=all`/`-1` (saare in-sync replicas likhein — safest).

## 7. Delivery semantics — interview ka favourite

- **At-most-once:** message ek baar try, fail hua to gaya. Fast, par loss possible.
- **At-least-once:** consumer ack dena bhooke retry — **duplicate possible**. Isliye consumer ko **idempotent** banana padta hai.
- **Exactly-once:** sabse mehnga — idempotency + transactions chahiye. Practically at-least-once + idempotent consumer hi zyada common hai.

> 💡 **Yaad rakh:** Exactly-once internet par na ho sake to bhi **application level par** ho sakta hai — message ke saath unique id bhejo, consumer `if (seen(id)) skip else process + mark seen` kare.

## 8. Coordination aur scaling

- **Producer scaling:** koi bhi broker se metadata (partition list, leader info) le, phir seedha leader par message bheje.
- **Consumer scaling:** naye consumer group mein membership change hua to group **rebalance** karta hai — partitions redistribute karo.
- **Hot partition problem:** ek key bahut popular ho to us partition par load zyada. Solution: partition key ko aur fine-grained karo (jaise `user_id` ki jagah `user_id + random`), ya hot key ko dedicated partition de do — par ordering ka dhyan rakhna.

## Interview mein kya bolna hai

- Requirements: KB messages, 2-week retention, ordering, configurable delivery semantics
- Model: pub-sub + topic/partition/broker/offset/consumer group
- Storage: WAL + segments + batching + immutable messages (HDD sequential access)
- Replication factor 3, leader per partition, acks trade-off
- Delivery semantics: at-least-once + idempotent consumer
- Hot partition aur rebalance ka zikr karo
