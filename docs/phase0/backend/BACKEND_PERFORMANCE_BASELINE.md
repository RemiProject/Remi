# Local measurements | 0e46c03

Windows host, Node 24.21.0, AMD Ryzen 5 5600H, 12 logical CPUs, 17,024,741,376 bytes RAM. Nest and the load generator shared one process. Local PostgreSQL 18 and SeaweedFS ran in Docker. Data set was the seeded p0fresh database. Other local workloads were present. No external provider was contacted. The API throttle was raised only in QA. No production throughput or SLA is inferred.

| Observation | Count | Concurrency | Errors | p50 ms | p95 ms | p99 ms | Total ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| GraphQL foods first 10, id and name | 200 | 8 | 0 | 47.18 | 70.55 | 118.96 | 1,398 |
| Separate SQL active foods ordered by name, limit 10 | 120 | 1 | 0 | 2.51 | 2.85 | 2.99 | 308 |

One warm-up, nearest-rank percentiles. The SQL query is a separate baseline, not a breakdown of the resolver. Process CPU during the HTTP sample was 1.672 user seconds and 0.453 system seconds. RSS endpoints were 283,344,896 and 324,632,576 bytes. The database had 12 connections at sampling time against the server limit of 100. This includes instrumentation and idle connections.

Private cleanup drill with pollers otherwise disabled, forced one-attempt dead lettering, newly constructed workers and real isolated S3 deletion. Fresh backlog 6, failure cycle 165 ms, recovery 329 ms (about 18 rows/s in this small batch). Legacy backlog 5, failure cycle 41 ms, recovery 59 ms (about 85 rows/s). Two concurrent workers claimed exactly the backlog count. The samples include a requeue and assertions in the failure interval. The storage error was injected. These values do not characterize a sustained queue.

Closing and reopening the local application made the catalogue unavailable and then readable again. verify-phase0-outage cut only its test database proxy. Readiness changed from HTTP 200 to 503, liveness stayed 200, metrics were hidden and the next readiness request succeeded 31 ms after reconnect. No cluster was stopped. Concurrent receipt retries, a rollback and denied payload changes were separately asserted. Full host failure, provider outages, high-volume tests, multi-replica contention and off-site disaster recovery remain open.
