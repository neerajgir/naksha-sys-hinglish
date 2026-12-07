# Design s3-like-object-storage — Hinglish mein

## Core idea: immutable object, key-value API

Bucket (globally unique) → Object (key + data + metadata). Objects immutable: update = new version/delete. Write once, read many (LinkedIn research: 95% reads). Flat namespace, no hierarchy. 100PB/year, 6-nines durability (99.9999%), 4-nines availability (99.99%).

## Write path

PUT object: client → front-end → allocate storage nodes (consistent hash on key? Actually CRUSH-ish placement) → write to N replicas (erasure coding cheaper: k+m). Commit only after quorum (e.g., metadata written aur at least k+m/2 data fragments).

Large files: multipart upload — chunks parallel, then composed; resumable.

## Read path

GET: metadata index se node list → nearest healthy replica → stream. Range read for partial. Listing bucket: metadata store sorted index on `(bucket, key)` — paginated cursor.

## Metadata store

Strongly consistent (etcd/ZooKeeper-class or Raft-replicated SQL). Har object: bucket, key, size, checksum (CRC32/MD5), version, node list, created. Metadata volume: 0.68B objects × 1KB ≈ 680TB — sharded store.

## Versioning + GC

Versioning: delete marker, purane versions retention policy ke hisaab se purify. Garbage collection: orphaned chunks (failed uploads) — periodic sweep node storage vs metadata reconcile.

## Erasure coding vs replication

Replication simple, 3x cost. Erasure coding (e.g., Reed-Solomon 10+4) ~1.4x overhead, more CPU, slower repair — cold data ke liye perfect. S3 durability target achieve karne ke liye EC + multi-AZ.

## Interview tips

- Block vs file vs object table bolo — immutability key point
- Numbers: 100PB/yr, 99.9999% durability, 99.99% availability, 0.68B objects
- Metadata vs data alag stores
- Multipart upload for large/resumable
- GC reconcile orphans — warna storage leak
