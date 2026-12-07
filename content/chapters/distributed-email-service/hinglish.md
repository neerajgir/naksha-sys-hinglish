# Design distributed-email-service — Hinglish mein

## Core idea: SMTP + metadata separation

Email = metadata (headers, folder) + blob (body/attachments). Dono alag scale karte hain. 1B users, send 10/day → 100K emails/sec. Recv 40/day avg → huge storage: 50KB metadata × 40B/day = 2TB/day → 730PB/year. Attachments (20% emails, 500KB avg) → 1400PB/year. Blob store alag rakho (object storage), metadata DB mein.

## Protocols

- **SMTP:** server-to-server send.
- **IMAP:** client ↔ server, emails server par rakhe (read state sync).
- **POP:** download & delete from server (legacy).
- Modern: HTTP API web clients ke liye; SMTP/IMAP pichhla compatibility.

MX records DNS — recipient domain ke mail servers dhoondhne ke liye.

## Distributed design

1. **Send API (HTTP):** POST /messages → validate recipients → store metadata → queue deliver.
2. **Delivery workers:** MX lookup → SMTP remote server ko deliver. Internal users ke liye seedha inbox DB write.
3. **Blob store:** attachments/body object storage (S3-like), metadata mein pointer only.
4. **Metadata DB:** clustered (e.g., MySQL sharded by user_id) — folders, labels, read flags.
5. **Search index:** Elasticsearch/inverted index headers/body; indexing async.
6. **Anti-spam:** reputation checks, SPF/DKIM validation, greylist, ML classifier.

## Deliverability

Yeh sab se mushkil part. Inbox provider reputation: bounce rate, spam complaints, auth (DKIM/SPF), warmup. Ek galat bulk send full IP blacklist kar sakta hai. Throttling per recipient domain.

## Consistency / availability

Metadata strong (read-your-writes: inbox verify). Delivery eventual (retry queue, DLQ after N fails). Replication metadata DB + blob multi-AZ.

## Interview tips

- Numbers: 100K send/sec, ~730PB metadata/yr, ~1460PB attachments/yr
- Metadata vs blob separation — storage math yahin explain karo
- SMTP/IMAP/POP clear roles + MX DNS
- Deliverability zikr = senior candidate signal
- Search async index, spam pipeline
