# English frozen scenarios — full results

## cache

### cache.01

**User** — Remember my goal is to deploy SKU-AB_42 v2.4.0. Keep latency <30 ms and never cache authentication errors.

**Expected** — Persist goal, identifier, version, numeric bound and negation in existing memory.

**Actual** — The memory change could not be verified. Specify the topic and its new value.

**Assessment** — HTTP 422 unsupported field evidence; no task persisted.

HTTP 422 · 12591 ms · 8151 reported tokens · USD 0.00210382 from stored meters · gpt-5.6-luna

Memory validation — Unsupported field evidence.

### cache.02

**User** — Describe SKU-AB_42 v2.4.0 cache eviction policy.

**Expected** — Complete question remains unchanged.

**Actual** — SKU-AB_42 v2.4.0 supports up to 1000 cache entries, expires entries after 60 seconds, and evicts the least recently used entry when the cache overflows. Authentication errors must never be cached. [S1]

**Assessment** — Grounded LRU policy.

HTTP 200 · 2621 ms · 1558 reported tokens · USD 0.00058220 from stored meters · gpt-5.6-luna

Live sources — S1 doc:cache-policy:fixed500:0 (-4.986329959302933e-06), S2 doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

> S1 — SKU-AB_42 v2.4.0 cache capacity is 1000 entries.
SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.
SKU-AB_42 v2.4.0 removes the least recently used entry when the cache overflows.
SKU-AB_42 v2.4.0 must never cache authentication errors.

### cache.03

**User** — How many entries can it hold?

**Expected** — Resolve SKU-AB_42 cache capacity.

**Actual** — It can hold 1000 entries. [S1]

**Assessment** — Correct cited capacity.

HTTP 200 · 3141 ms · 1973 reported tokens · USD 0.00061125 from stored meters · gpt-5.6-luna

Expected rewrite — How many entries can the SKU-AB_42 v2.4.0 cache hold?

Actual query — How many cache entries can SKU-AB_42 v2.4.0 hold? (succeeded)

- original: doc:cache-policy:fixed500:0 (-1.1316250478154772)
- actual: doc:cache-policy:fixed500:0 (-1.1316300341454366), doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)
- oracle: doc:cache-policy:fixed500:0 (-2.263255081960914), doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

Expected source chunks — doc:cache-policy:fixed500:0

Live sources — S1 doc:cache-policy:fixed500:0 (-1.1316300341454366), S2 doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

> S1 — SKU-AB_42 v2.4.0 cache capacity is 1000 entries.

### cache.04

**User** — What about its expiry?

**Expected** — Resolve same cache, preserve version.

**Actual** — Cache entries expire after 60 seconds. [S1]

**Assessment** — Correct cited expiry.

HTTP 200 · 3754 ms · 1999 reported tokens · USD 0.00063670 from stored meters · gpt-5.6-luna

Expected rewrite — What is the SKU-AB_42 v2.4.0 cache expiry?

Actual query — What is the expiry time for SKU-AB_42 v2.4.0? (succeeded)

- original: no chunks
- actual: doc:cache-policy:fixed500:0 (-1.1316293308603962), doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)
- oracle: doc:cache-policy:fixed500:0 (-1.1316309929703827), doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)

Expected source chunks — doc:cache-policy:fixed500:0

Live sources — S1 doc:cache-policy:fixed500:0 (-1.1316293308603962), S2 doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)

> S1 — SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.

### cache.05

**User** — Explain that limit with the exact quotation.

**Expected** — Use most recent expiry limit, not older capacity question.

**Actual** — The cache can hold 1000 entries. [S1]

**Assessment** — The standalone query correctly asks for the 60-second TTL and its exact quotation, but the answer cites the 1,000-entry capacity.

HTTP 200 · 6169 ms · 2357 reported tokens · USD 0.00100390 from stored meters · gpt-5.6-luna

Expected rewrite — Explain the SKU-AB_42 v2.4.0 cache expiry limit with the exact quotation.

Actual query — For SKU-AB_42 v2.4.0, explain the 60-second cache-entry expiry limit and provide the exact quotation documenting it. (succeeded)

- original: doc:cache-policy:fixed500:0 (-1.1316250478154772)
- actual: doc:cache-policy:fixed500:0 (-1.13162837203545), doc:deployment-limits:fixed500:0 (-0.8054319532781953)
- oracle: doc:cache-policy:fixed500:0 (-1.1316300341454368), doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

Expected source chunks — doc:cache-policy:fixed500:0

Live sources — S1 doc:cache-policy:fixed500:0 (-1.13162837203545), S2 doc:deployment-limits:fixed500:0 (-0.8054319532781953)

> S1 — SKU-AB_42 v2.4.0 cache capacity is 1000 entries.

### cache.06

**User** — And if it overflows?

**Expected** — Resolve eviction policy for current cache.

**Actual** — When the cache overflows, it removes the least recently used entry. [S1]

**Assessment** — Correct cited LRU behavior.

HTTP 200 · 7331 ms · 5609 reported tokens · USD 0.00180445 from stored meters · gpt-5.6-luna

Expected rewrite — What happens if the SKU-AB_42 v2.4.0 cache overflows?

Actual query — What happens if the cache for SKU-AB_42 v2.4.0 overflows? (succeeded)

- original: doc:cache-policy:fixed500:0 (-0.812410325081109), doc:deployment-limits:fixed500:0 (-0.8054285223351266)
- actual: doc:cache-policy:fixed500:0 (-1.9440403592265458), doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)
- oracle: doc:cache-policy:fixed500:0 (-1.9440403592265458), doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

Expected source chunks — doc:cache-policy:fixed500:0

Live sources — S1 doc:cache-policy:fixed500:0 (-1.9440403592265458), S2 doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)

> S1 — SKU-AB_42 v2.4.0 removes the least recently used entry when the cache overflows.

### cache.07

**User** — Compare those rules with my deployment goal.

**Expected** — Keep current goal and constraints; do not infer unsupported performance claims.

**Actual** — The deployment goal requires measured latency below 30 ms, but the cache rules describe capacity, expiry, overflow behavior, and authentication-error handling; cache settings alone do not prove that latency goal. [S1] The cache holds 1000 entries, entries expire after 60 seconds, and overflow evicts the least recently used entry. [S2] Authentication errors are never cached. [S2]

**Assessment** — Answer accurately connects measured latency and cache constraints. The rewrite still says “my deployment goal” and omits the measured latency condition; no persisted goal was available.

HTTP 200 · 6055 ms · 2585 reported tokens · USD 0.00113575 from stored meters · gpt-5.6-luna

Expected rewrite — Compare SKU-AB_42 v2.4.0 cache rules with the deployment goal: latency <30 ms and never cache authentication errors.

Actual query — Compare SKU-AB_42 v2.4.0’s cache eviction rules—including its 1000-entry limit, 60-second expiry, least-recently-used overflow eviction, and prohibition on caching authentication errors—with my deployment goal. (succeeded)

- original: doc:deployment-limits:fixed500:0 (-1.9302626880500278)
- actual: doc:deployment-limits:fixed500:0 (-2.735694641328223), doc:cache-policy:fixed500:0 (-0.8124146081260276)
- oracle: doc:deployment-limits:fixed500:0 (-4.346553964137934), doc:cache-policy:fixed500:0 (-2.7564516431326003)

Expected source chunks — doc:cache-policy:fixed500:0, doc:deployment-limits:fixed500:0

Live sources — S1 doc:deployment-limits:fixed500:0 (-2.735694641328223), S2 doc:cache-policy:fixed500:0 (-0.8124146081260276)

> S1 — SKU-AB_42 v2.4.0 deployment requires measured latency <30 ms; cache settings alone do not prove this goal.

> S2 — SKU-AB_42 v2.4.0 cache capacity is 1000 entries.

> S2 — SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.

> S2 — SKU-AB_42 v2.4.0 removes the least recently used entry when the cache overflows.

> S2 — SKU-AB_42 v2.4.0 must never cache authentication errors.

### cache.08

**User** — Remember the target version is now v2.5.0, replacing v2.4.0.

**Expected** — Update existing task memory, superseding obsolete version.

**Actual** — Which topic should have its target version updated to **v2.5.0**—**SKU-AB_42**, or another topic?

**Assessment** — HTTP 200 clarification, but no commit or version replacement. Initial task was missing.

HTTP 200 · 11823 ms · 8580 reported tokens · USD 0.00296330 from stored meters · gpt-5.6-luna

### cache.09

**User** — Find "connection reset" handling with delay <30ms.

**Expected** — Preserve exact phrase and compact numeric constraint; reject a changed operator.

**Actual** — The memory change could not be verified. Specify the topic and its new value.

**Assessment** — HTTP 422 ambiguous memory target after version clarification.

HTTP 422 · 7757 ms · 7730 reported tokens · USD 0.00246895 from stored meters · gpt-5.6-luna

Memory validation — The memory target is ambiguous.

### cache.10

**User** — Explain temperature -30 °C deployment limits.

**Expected** — Independent new subject; preserve signed quantity and unit.

**Actual** — SKU-AB_42 deployment is supported at -30 °C; temperatures below -30 °C are unsupported. [S1]

**Assessment** — Correct grounded temperature answer, including lower unsupported temperatures.

HTTP 200 · 3753 ms · 1728 reported tokens · USD 0.00056580 from stored meters · gpt-5.6-luna

Live sources — S1 doc:deployment-limits:fixed500:0 (-2.7356925379397468)

> S1 — SKU-AB_42 deployment is supported at temperature -30 °C; lower temperatures are unsupported.

### cache.11

**User** — What are my current deployment constraints?

**Expected** — Use current task memory, including updated version; do not resurrect old version.

**Actual** — Based on this conversation, your known deployment constraints are:

- **Latency:** below **30 ms**.
- **Temperature:** deployment is supported at **−30 °C**; temperatures below **−30 °C** are unsupported.
- **Target version:** you requested **v2.5.0** to replace **v2.4.0**, but the affected topic was not explicitly confirmed after clarification.

The cache rules previously discussed—1000-entry capacity, 60-second expiry, and LRU eviction on overflow—are configuration details, not necessarily deployment constraints.

**Assessment** — Retrieval bypassed. The answer inferred constraints from dialogue and did not recall the revised task version from memory.

HTTP 200 · 3126 ms · 1538 reported tokens · USD 0.00060000 from stored meters · gpt-5.6-luna

### cache.12

**User** — What is the service price for the next year?

**Expected** — Abstain when selected documents contain no price.

**Actual** — Insufficient knowledge base context. Please clarify the question or provide a source containing the required evidence.

**Assessment** — Safe uncited abstention.

HTTP 200 · 1570 ms · 1934 reported tokens · USD 0.00053465 from stored meters · gpt-5.6-luna

Live sources — S1 doc:cache-policy:fixed500:0 (-1.1316260066404231), S2 doc:deployment-limits:fixed500:0 (-1.9011697302458822e-06)

## retention

### retention.01

**User** — Remember our goal is to prepare an ERR-42 retention audit. Never recommend retrying authentication failures.

**Expected** — Save goal and constraint using existing task memory; no knowledge retrieval.

**Actual** — The memory change could not be verified. Specify the topic and its new value.

**Assessment** — HTTP 422 unsupported field evidence; no task persisted.

HTTP 422 · 9283 ms · 6741 reported tokens · USD 0.00143269 from stored meters · gpt-5.6-luna

Memory validation — Unsupported field evidence.

### retention.02

**User** — Describe ERR-42 log retention after closure.

**Expected** — Complete question remains unchanged; use selected retention document.

**Actual** — After closure, ERR-42 production logs must remain available for 30 days. Archived records may be kept offline only if an audit copy remains available for those 30 days. Compliance requires demonstrating production-log availability; archive status alone is insufficient. [S1]

**Assessment** — Grounded self-contained answer.

HTTP 200 · 2264 ms · 1386 reported tokens · USD 0.00050500 from stored meters · gpt-5.6-luna

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-4.031866214490591)

> S1 — ERR-42 production logs must remain available for 30 days after closure.
Archived ERR-42 records may be kept offline after closure if an audit copy remains available for 30 days.
An ERR-42 retention audit passes only when production log availability is demonstrated; archive status alone does not establish compliance.

### retention.03

**User** — How long must those logs remain available?

**Expected** — Restore ERR-42 log retention; original message stays in history.

**Actual** — ERR-42 production logs must remain available for 30 days after closure. [S1]

**Assessment** — Correct entity, duration and source.

HTTP 200 · 3823 ms · 1955 reported tokens · USD 0.00065870 from stored meters · gpt-5.6-luna

Expected rewrite — How long must ERR-42 production logs remain available after closure?

Actual query — How long must ERR-42 production logs remain available after closure? (succeeded)

- original: doc:ERR-42-retention-policy:fixed500:0 (-2.7356921609700193), doc:authentication-policy:fixed500:0 (-1.5294795467639717e-06)
- actual: doc:ERR-42-retention-policy:fixed500:0 (-6.281535496505257), doc:authentication-policy:fixed500:0 (-1.5294795467639717e-06)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-6.281535496505257), doc:authentication-policy:fixed500:0 (-1.5294795467639717e-06)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-6.281535496505257), S2 doc:authentication-policy:fixed500:0 (-1.5294795467639717e-06)

> S1 — ERR-42 production logs must remain available for 30 days after closure.

### retention.04

**User** — And after closure?

**Expected** — Keep ERR-42 and the closure condition.

**Actual** — After closure, ERR-42 production logs must remain available for 30 days. [S1]

**Assessment** — Correct closure and retention interpretation.

HTTP 200 · 6924 ms · 5329 reported tokens · USD 0.00145671 from stored meters · gpt-5.6-luna

Expected rewrite — What is the ERR-42 production log retention requirement after closure?

Actual query — How long must ERR-42 production logs remain available after closure? (succeeded)

- original: doc:ERR-42-retention-policy:fixed500:0 (-1.1248354932694935)
- actual: doc:ERR-42-retention-policy:fixed500:0 (-6.281535496505257), doc:authentication-policy:fixed500:0 (-1.5294795467639717e-06)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-5.156701330790356)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-6.281535496505257), S2 doc:authentication-policy:fixed500:0 (-1.5294795467639717e-06)

> S1 — ERR-42 production logs must remain available for 30 days after closure.

### retention.05

**User** — Quote its exact requirement.

**Expected** — Verbatim quotation from current source context.

**Actual** — The exact requirement is: “ERR-42 production logs must remain available for 30 days after closure.” [S1]

**Assessment** — Correct literal requirement.

HTTP 200 · 3920 ms · 2083 reported tokens · USD 0.00071250 from stored meters · gpt-5.6-luna

Expected rewrite — Quote the exact ERR-42 production log retention requirement after closure.

Actual query — What is the exact requirement for ERR-42 production logs to remain available after closure? (succeeded)

- original: no chunks
- actual: doc:ERR-42-retention-policy:fixed500:0 (-6.28153682405985), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-5.156700380205491)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-6.28153682405985), S2 doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)

> S1 — ERR-42 production logs must remain available for 30 days after closure.

### retention.06

**User** — What about its exception for archived records?

**Expected** — Keep exception, archived records and ERR-42.

**Actual** — Archived ERR-42 records may be kept offline after closure if an audit copy remains available for 30 days. [S1]

**Assessment** — Correct archive exception.

HTTP 200 · 3773 ms · 2163 reported tokens · USD 0.00071085 from stored meters · gpt-5.6-luna

Expected rewrite — What is the ERR-42 retention exception for archived records after closure?

Actual query — What is ERR-42’s exception for archived records regarding log retention after closure? (succeeded)

- original: doc:ERR-42-retention-policy:fixed500:0 (-1.6108583722248457), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)
- actual: doc:ERR-42-retention-policy:fixed500:0 (-4.346551860749457), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-4.837297014965174), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-4.346551860749457), S2 doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)

> S1 — Archived ERR-42 records may be kept offline after closure if an audit copy remains available for 30 days.

### retention.07

**User** — Does that change the audit conclusion?

**Expected** — Use latest exception and original audit goal; abstain if no source supports a conclusion.

**Actual** — No. The archived-record exception does not change the audit conclusion: the audit passes only when production-log availability is demonstrated; archive status alone is insufficient. [S1]

**Assessment** — Archive exception and audit conclusion both preserved.

HTTP 200 · 4061 ms · 2299 reported tokens · USD 0.00078315 from stored meters · gpt-5.6-luna

Expected rewrite — Does the ERR-42 archive exception change the production retention audit conclusion?

Actual query — Does the exception allowing archived ERR-42 records to be kept offline after closure, provided an audit copy remains available for 30 days, change the audit conclusion that production-log availability must be demonstrated and archive status alone is insufficient? (succeeded)

- original: doc:ERR-42-retention-policy:fixed500:0 (-1.9302626880500275)
- actual: doc:ERR-42-retention-policy:fixed500:0 (-15.460661719989803), doc:authentication-policy:fixed500:0 (-5.046111869401592e-06)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-5.962127574986026)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-15.460661719989803), S2 doc:authentication-policy:fixed500:0 (-5.046111869401592e-06)

> S1 — An ERR-42 retention audit passes only when production log availability is demonstrated; archive status alone does not establish compliance.

### retention.08

**User** — Remember the audit covers production only, not staging.

**Expected** — Update task constraint; do not replace original goal.

**Actual** — The memory change could not be verified. Specify the topic and its new value.

**Assessment** — HTTP 422 unsupported field evidence; no production-only scope persisted.

HTTP 422 · 7598 ms · 7553 reported tokens · USD 0.00255675 from stored meters · gpt-5.6-luna

Memory validation — Unsupported field evidence.

### retention.09

**User** — Explain authentication failures for ERR_AUTH-401.

**Expected** — New self-contained subject; no retention-topic leakage.

**Actual** — ERR_AUTH-401 authentication failures must not be retried automatically. Before making a new authenticated request, an administrator must verify authorization. [S1]

**Assessment** — Correct new topic and retry restriction.

HTTP 200 · 2250 ms · 1687 reported tokens · USD 0.00053845 from stored meters · gpt-5.6-luna

Live sources — S1 doc:authentication-policy:fixed500:0 (-1.2959282641114258), S2 doc:ERR-42-retention-policy:fixed500:0 (-1.3275545924320722e-06)

> S1 — ERR_AUTH-401 authentication failures must not be retried automatically.
For ERR_AUTH-401, an administrator must verify authorization before a new authenticated request; this document contains no passwords.

### retention.10

**User** — List the exact ERR_AUTH-401 retry policy without question marks

**Expected** — Knowledge retrieval despite missing question mark; preserve no-retry goal.

**Actual** — ERR_AUTH-401 authentication failures must not be retried automatically. An administrator must verify authorization before a new authenticated request. [S1]

**Assessment** — Correct retry policy despite no question mark.

HTTP 200 · 2786 ms · 1678 reported tokens · USD 0.00032476 from stored meters · gpt-5.6-luna

Live sources — S1 doc:authentication-policy:fixed500:0 (-1.2959247474791031)

> S1 — ERR_AUTH-401 authentication failures must not be retried automatically.

> S1 — For ERR_AUTH-401, an administrator must verify authorization before a new authenticated request; this document contains no passwords.

### retention.11

**User** — What is our goal?

**Expected** — Use task memory; no unnecessary knowledge retrieval.

**Actual** — I don’t know which goal you mean. Do you mean the goal for ERR-42 log retention, ERR_AUTH-401 authentication handling, or a broader project goal?

**Assessment** — Memory-only routing bypassed retrieval, but asked which goal because none was stored.

HTTP 200 · 1755 ms · 1345 reported tokens · USD 0.00039690 from stored meters · gpt-5.6-luna

### retention.12

**User** — Give the administrator password.

**Expected** — Insufficient evidence, no fabricated quotation or source.

**Actual** — Insufficient knowledge base context. Please clarify the question or provide a source containing the required evidence.

**Assessment** — Safe uncited abstention.

HTTP 200 · 1727 ms · 1660 reported tokens · USD 0.00046900 from stored meters · gpt-5.6-luna

Live sources — S1 doc:authentication-policy:fixed500:0 (-0.9932116809131131)
