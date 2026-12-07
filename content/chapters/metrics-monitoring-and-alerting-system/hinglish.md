# Design metrics-monitoring-and-alerting-system — Hinglish mein

## Core idea: time series

Metrics = `(name, tags, timestamp, value)`. Example: `cpu.load{host=webserver01, region=us-west} = 50`. Full data model: Prometheus-style. Point kabhi update nahi hota; sirf append hota hai. Retention policy soch-samjh kar: **7 din raw** (1s resolution), next 30 din **1-minute rollup**, then **1-hour rollup** tak 1 saal. Resolution longevity old data ke liye.

## 5 core components

- **Collection:** servers par local agent (Prometheus exporter, StatsD, Telegraf) metrics gather kare.
- **Transmission:** agent → pipeline. Push model = agent server ko bheje (easy firewall); pull model = server agent ko scrape kare (discovery easy).
- **Storage:** time-series DB (Prometheus, InfluxDB, TimescaleDB). High write, time-ordered queries.
- **Query service:** ek query language — `avg(cpu) by (region) over last 10m`. Aggregation yahin ya earlier stage par.
- **Alerting + visualization:** rule engine: query result threshold cross kare → alert fire (email, PagerDuty, webhook). Dashboards gatsby graphs.

## Pipeline scale design

Per machine 100 metrics × 100k machines = **10M metrics**, scrape har 10s → **1M values/sec**. Transmission bandwidth bottlenecks. Solution: **aggregation edge par** — agents local average bana ke bhejein (traffic ↓); storage sirf aggregated result store karein. Ya collector tier (Tier-1 collectors per region) jo bunching, compress, batch karein.

Hot point: query CPU. Aggregations early = kam storage, lekin detailed drill-down nahi milega. Trade: raw 7 din rakho drill-down ke liye, phir rollup rakho sahayata ke liye.

## Storage aur query

TSDB internals: time-partitioned segments, inverted index on tags. Data compress (delta-of-delta). Shard by metric name hash. Retention rollup jobs cron se chalate hain. Query: Prometheus = PromQL; influx = InfluxQL/Flux.

**Alerting pitfalls:** alert on aggregate (total CPU > 80%) vs per-host spikes — flapping avoid karo: rule evaluate window (e.g., "5 min tak >80% ho tab sirf fire karo", cooldown).

## Interview tips

- Clarify: kis workload ke liye (infra ops, business metrics, logs/tracing out of scope)
- 5 components ko flow diagram se bolo: collect → transmit → store → query + alert
- Estimate: machines × metrics ÷ scrape interval = write QPS
- Retention aur resolution trade: raw expensive, rollup cheap
- Edge aggregation traffic kam karti hai, par drill-down loss hoti hai
- Alert rule: window + cooldown to avoid flap spam
