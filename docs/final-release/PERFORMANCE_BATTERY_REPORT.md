# Performance and battery

| Observation | Measurement | Scope |
| --- | --- | --- |
| Hot QA launcher resume | Android reported 41 ms total and 42 ms wait | One sample, already active process, excludes content load |
| QA alert enqueue while backgrounded | App stopped at 16:17:13, enqueue at 16:17:14 local | State ordering only, no network latency inferred |
| Thirty-day Activity | Up to 90 individual requests reduced to a maximum of six, three for today and three calendar-grouped queries | Structural count. Owner confirmed all ranges opened |
| Samsung QA observations | Approximately 16:10–16:30 Cairo time, interrupted by builds and owner interaction | No continuous soak or battery claim |

History uses independent per-metric timeouts. A missing history group does not count as a zero reading. Widget refresh is opportunistic while the account and permissions are active. There was no performance-driven redesign. Previous timing measurements from different APKs are excluded. Final release cold and warm latency distributions, scrolling, image fetch, memory pressure, ANR and crash monitoring, offline recovery, profiling on large collections, database latency and sustained battery behavior remain unverified.