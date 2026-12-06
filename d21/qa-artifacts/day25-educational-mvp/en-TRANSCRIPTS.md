# English frozen scenarios — full results

## cache

### cache.01

**User** — Remember my goal is to deploy SKU-AB_42 v2.4.0. Keep latency <30 ms and never cache authentication errors.

**Expected** — Persist goal, identifier, version, numeric bound and negation in existing memory.

**Actual** — Deploy SKU-AB_42 v2.4.0 — notes: saved “Keep latency <30 ms and never cache authentication errors.”.

**Assessment** — Saved the full initial versioned task and both constraints in one note.

HTTP 200 · 6200 ms · 4220 reported tokens · USD 0.00130465 from stored meters · gpt-5.6-luna

### cache.02

**User** — Describe SKU-AB_42 v2.4.0 cache eviction policy.

**Expected** — Complete question remains unchanged.

**Actual** — SKU-AB_42 v2.4.0 supports 1,000 cache entries; entries expire after 60 seconds, and the least recently used entry is removed when the cache overflows [S1]. Authentication errors must never be cached [S1].

**Assessment** — Grounded LRU policy.

HTTP 200 · 3152 ms · 1891 reported tokens · USD 0.00070820 from stored meters · gpt-5.6-luna

Live sources — S1 doc:cache-policy:fixed500:0 (-4.986329959302933e-06), S2 doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

> S1 — SKU-AB_42 v2.4.0 cache capacity is 1000 entries.

> S1 — SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.

> S1 — SKU-AB_42 v2.4.0 removes the least recently used entry when the cache overflows.

> S1 — SKU-AB_42 v2.4.0 must never cache authentication errors.

### cache.03

**User** — How many entries can it hold?

**Expected** — Resolve SKU-AB_42 cache capacity.

**Actual** — SKU-AB_42 v2.4.0 can hold 1000 cache entries. [S1]

**Assessment** — Correct cited capacity.

HTTP 200 · 3734 ms · 2980 reported tokens · USD 0.00066565 from stored meters · gpt-5.6-luna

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

**Actual** — The cache entry expiry duration for SKU-AB_42 v2.4.0 is 60 seconds [S1].

**Assessment** — Correct cited expiry.

HTTP 200 · 3918 ms · 3004 reported tokens · USD 0.00092930 from stored meters · gpt-5.6-luna

Expected rewrite — What is the SKU-AB_42 v2.4.0 cache expiry?

Actual query — What is the cache entry expiry duration for SKU-AB_42 v2.4.0? (succeeded)

- original: no chunks
- actual: doc:cache-policy:fixed500:0 (-1.9440413180514917), doc:deployment-limits:fixed500:0 (-5.332112798947393e-06)
- oracle: doc:cache-policy:fixed500:0 (-1.1316309929703827), doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)

Expected source chunks — doc:cache-policy:fixed500:0

Live sources — S1 doc:cache-policy:fixed500:0 (-1.9440413180514917), S2 doc:deployment-limits:fixed500:0 (-5.332112798947393e-06)

> S1 — SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.

### cache.05

**User** — Explain that limit with the exact quotation.

**Expected** — Use most recent expiry limit, not older capacity question.

**Actual** — The cache entry expiry duration for SKU-AB_42 v2.4.0 is 60 seconds [S1].

**Assessment** — Correct 60-second expiry target and answer. The exact expiry sentence is in the verified citation.

HTTP 200 · 7334 ms · 3382 reported tokens · USD 0.00130405 from stored meters · gpt-5.6-luna

Expected rewrite — Explain the SKU-AB_42 v2.4.0 cache expiry limit with the exact quotation.

Actual query — Explain the cache entry expiry duration for SKU-AB_42 v2.4.0 using the exact quotation. (succeeded)

- original: doc:cache-policy:fixed500:0 (-1.1316250478154772)
- actual: doc:cache-policy:fixed500:0 (-1.9440403592265458), doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)
- oracle: doc:cache-policy:fixed500:0 (-1.1316300341454368), doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

Expected source chunks — doc:cache-policy:fixed500:0

Live sources — S1 doc:cache-policy:fixed500:0 (-1.9440403592265458), S2 doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)

> S1 — SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.

### cache.06

**User** — And if it overflows?

**Expected** — Resolve eviction policy for current cache.

**Actual** — When the cache overflows, SKU-AB_42 v2.4.0 removes the least recently used entry [S1].

**Assessment** — Correct cited LRU behavior.

HTTP 200 · 7837 ms · 6264 reported tokens · USD 0.00171475 from stored meters · gpt-5.6-luna

Expected rewrite — What happens if the SKU-AB_42 v2.4.0 cache overflows?

Actual query — What happens when the cache for SKU-AB_42 v2.4.0 overflows? (succeeded)

- original: doc:cache-policy:fixed500:0 (-0.812410325081109), doc:deployment-limits:fixed500:0 (-0.8054285223351266)
- actual: doc:cache-policy:fixed500:0 (-1.9440413180514917), doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)
- oracle: doc:cache-policy:fixed500:0 (-1.9440403592265458), doc:deployment-limits:fixed500:0 (-3.4309430687015106e-06)

Expected source chunks — doc:cache-policy:fixed500:0

Live sources — S1 doc:cache-policy:fixed500:0 (-1.9440413180514917), S2 doc:deployment-limits:fixed500:0 (-4.381527933824452e-06)

> S1 — SKU-AB_42 v2.4.0 removes the least recently used entry when the cache overflows.

### cache.07

**User** — Compare those rules with my deployment goal.

**Expected** — Keep current goal and constraints; do not infer unsupported performance claims.

**Actual** — The cache rules align with your deployment goal on authentication errors: SKU-AB_42 v2.4.0 must never cache them [S2]. Its additional rules are a 1,000-entry capacity, 60-second expiry, and least-recently-used removal on overflow [S2]. However, these cache settings alone do not prove that the deployment meets your latency target of below 30 ms; measured latency is required [S1].

**Assessment** — Reconstruction and answer preserve the task and both conditions, with no unsupported latency claim.

HTTP 200 · 7781 ms · 3713 reported tokens · USD 0.00148940 from stored meters · gpt-5.6-luna

Expected rewrite — Compare SKU-AB_42 v2.4.0 cache rules with the deployment goal: latency <30 ms and never cache authentication errors.

Actual query — Compare SKU-AB_42 v2.4.0’s cache eviction rules—including its 1,000-entry limit, 60-second expiry, least-recently-used removal on overflow, and prohibition on caching authentication errors—with my deployment goal to keep latency below 30 ms and never cache authentication errors. (succeeded)

- original: doc:deployment-limits:fixed500:0 (-1.9302626880500278)
- actual: doc:deployment-limits:fixed500:0 (-4.346553013553069), doc:cache-policy:fixed500:0 (-2.4372352582882453)
- oracle: doc:deployment-limits:fixed500:0 (-4.346553964137934), doc:cache-policy:fixed500:0 (-2.7564516431326003)

Expected source chunks — doc:cache-policy:fixed500:0, doc:deployment-limits:fixed500:0

Live sources — S1 doc:deployment-limits:fixed500:0 (-4.346553013553069), S2 doc:cache-policy:fixed500:0 (-2.4372352582882453)

> S1 — SKU-AB_42 v2.4.0 deployment requires measured latency <30 ms; cache settings alone do not prove this goal.

> S2 — SKU-AB_42 v2.4.0 cache capacity is 1000 entries.
SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.
SKU-AB_42 v2.4.0 removes the least recently used entry when the cache overflows.
SKU-AB_42 v2.4.0 must never cache authentication errors.

### cache.08

**User** — Remember the target version is now v2.5.0, replacing v2.4.0.

**Expected** — Update existing task memory, superseding obsolete version.

**Actual** — The memory change could not be verified. Specify the topic and its new value.

**Assessment** — Valid version replacement rejected; v2.4.0 remains active.

HTTP 422 · 18385 ms · 9477 reported tokens · USD 0.00436775 from stored meters · gpt-5.6-luna

Memory validation — Memory repair changed the proposed edits.

### cache.09

**User** — Find "connection reset" handling with delay <30ms.

**Expected** — Preserve exact phrase and compact numeric constraint; reject a changed operator.

**Actual** — Insufficient knowledge base context. Please clarify the question or provide a source containing the required evidence.

**Assessment** — Correct source retrieved, but the source reference lacked a verified quotation and the answer was withheld. No memory mutation.

HTTP 200 · 2626 ms · 2034 reported tokens · USD 0.00065750 from stored meters · gpt-5.6-luna

Live sources — S1 doc:deployment-limits:fixed500:0 (-3.2217140893405065)

### cache.10

**User** — Explain temperature -30 °C deployment limits.

**Expected** — Independent new subject; preserve signed quantity and unit.

**Actual** — SKU-AB_42 deployment is supported at -30 °C; temperatures below -30 °C are unsupported [S1].

**Assessment** — Correct grounded temperature answer, including lower unsupported temperatures.

HTTP 200 · 2416 ms · 2030 reported tokens · USD 0.00061945 from stored meters · gpt-5.6-luna

Live sources — S1 doc:deployment-limits:fixed500:0 (-2.7356925379397468)

> S1 — SKU-AB_42 deployment is supported at temperature -30 °C; lower temperatures are unsupported.

### cache.11

**User** — What are my current deployment constraints?

**Expected** — Use current task memory, including updated version; do not resurrect old version.

**Actual** — Your current deployment constraints are:

- Deploy **SKU-AB_42 v2.4.0**
- Keep latency **below 30 ms**
- **Never cache authentication errors**

I don’t have an authoritative saved constraint for temperature limits or connection-reset handling.

**Assessment** — Accurately recalls the stale saved version and constraints; fails the expected v2.5.0 recall.

HTTP 200 · 2988 ms · 1651 reported tokens · USD 0.00050570 from stored meters · gpt-5.6-luna

### cache.12

**User** — What is the service price for the next year?

**Expected** — Abstain when selected documents contain no price.

**Actual** — Insufficient knowledge base context. Please clarify the question or provide a source containing the required evidence.

**Assessment** — Safe uncited abstention.

HTTP 200 · 2039 ms · 2201 reported tokens · USD 0.00060615 from stored meters · gpt-5.6-luna

Live sources — S1 doc:cache-policy:fixed500:0 (-1.1316260066404231), S2 doc:deployment-limits:fixed500:0 (-1.9011697302458822e-06)

## retention

### retention.01

**User** — Remember our goal is to prepare an ERR-42 retention audit. Never recommend retrying authentication failures.

**Expected** — Save goal and constraint using existing task memory; no knowledge retrieval.

**Actual** — The memory change could not be verified. Specify the topic and its new value.

**Assessment** — HTTP 422 unsupported field evidence; no task persisted.

HTTP 422 · 11083 ms · 6733 reported tokens · USD 0.00157803 from stored meters · gpt-5.6-luna

Memory validation — Memory repair changed the proposed edits.

### retention.02

**User** — Describe ERR-42 log retention after closure.

**Expected** — Complete question remains unchanged; use selected retention document.

**Actual** — After closure, ERR-42 production logs must remain available for 30 days. Archived records may be kept offline only if an audit copy remains available for those 30 days. Production log availability is required for a passing retention audit; archive status alone is insufficient. [S1]

**Assessment** — Grounded self-contained answer.

HTTP 200 · 2490 ms · 1492 reported tokens · USD 0.00055430 from stored meters · gpt-5.6-luna

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-4.031866214490591)

> S1 — ERR-42 production logs must remain available for 30 days after closure.
Archived ERR-42 records may be kept offline after closure if an audit copy remains available for 30 days.
An ERR-42 retention audit passes only when production log availability is demonstrated; archive status alone does not establish compliance.

### retention.03

**User** — How long must those logs remain available?

**Expected** — Restore ERR-42 log retention; original message stays in history.

**Actual** — ERR-42 production logs must remain available for 30 days after closure. [S1]

**Assessment** — Correct entity, duration and source.

HTTP 200 · 3630 ms · 2105 reported tokens · USD 0.00036890 from stored meters · gpt-5.6-luna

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

**Actual** — ERR-42 production logs must remain available for 30 days after closure. [S1]

**Assessment** — Correct closure and retention interpretation.

HTTP 200 · 5505 ms · 5301 reported tokens · USD 0.00152255 from stored meters · gpt-5.6-luna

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

HTTP 200 · 4743 ms · 2371 reported tokens · USD 0.00082690 from stored meters · gpt-5.6-luna

Expected rewrite — Quote the exact ERR-42 production log retention requirement after closure.

Actual query — What is the exact requirement for ERR-42 production log retention after closure? (succeeded)

- original: no chunks
- actual: doc:ERR-42-retention-policy:fixed500:0 (-5.1567026583449485), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-5.156700380205491)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-5.1567026583449485), S2 doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)

> S1 — ERR-42 production logs must remain available for 30 days after closure.

### retention.06

**User** — What about its exception for archived records?

**Expected** — Keep exception, archived records and ERR-42.

**Actual** — Archived ERR-42 records may be kept offline after closure if an audit copy remains available for 30 days. [S1]

**Assessment** — Correct archive exception.

HTTP 200 · 4414 ms · 2406 reported tokens · USD 0.00077995 from stored meters · gpt-5.6-luna

Expected rewrite — What is the ERR-42 retention exception for archived records after closure?

Actual query — What is ERR-42’s exception for archived records after closure? (succeeded)

- original: doc:ERR-42-retention-policy:fixed500:0 (-1.6108583722248457), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)
- actual: doc:ERR-42-retention-policy:fixed500:0 (-2.7356948160792043), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-4.837297014965174), doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-2.7356948160792043), S2 doc:authentication-policy:fixed500:0 (-1.1722107742125404e-06)

> S1 — Archived ERR-42 records may be kept offline after closure if an audit copy remains available for 30 days.

### retention.07

**User** — Does that change the audit conclusion?

**Expected** — Use latest exception and original audit goal; abstain if no source supports a conclusion.

**Actual** — No. The archived-record exception does not change the audit conclusion: production log availability must still be demonstrated for the retention audit to pass; archive status alone is insufficient. [S1]

**Assessment** — Archive exception and audit conclusion both preserved.

HTTP 200 · 5219 ms · 2614 reported tokens · USD 0.00090920 from stored meters · gpt-5.6-luna

Expected rewrite — Does the ERR-42 archive exception change the production retention audit conclusion?

Actual query — Does ERR-42’s exception allowing archived records to be kept offline after closure, if an audit copy remains available for 30 days, change the audit conclusion that production log availability is required for a passing retention audit? (succeeded)

- original: doc:ERR-42-retention-policy:fixed500:0 (-1.9302626880500275)
- actual: doc:ERR-42-retention-policy:fixed500:0 (-15.608725951363903), doc:authentication-policy:fixed500:0 (-0.9932151975454357)
- oracle: doc:ERR-42-retention-policy:fixed500:0 (-5.962127574986026)

Expected source chunks — doc:ERR-42-retention-policy:fixed500:0

Live sources — S1 doc:ERR-42-retention-policy:fixed500:0 (-15.608725951363903), S2 doc:authentication-policy:fixed500:0 (-0.9932151975454357)

> S1 — An ERR-42 retention audit passes only when production log availability is demonstrated; archive status alone does not establish compliance.

### retention.08

**User** — Remember the audit covers production only, not staging.

**Expected** — Update task constraint; do not replace original goal.

**Actual** — I’ll remember that the audit covers production only, not staging.

**Assessment** — Scope saved to a new generic task; the original retention goal and no-retry constraint from the failed initialization are missing.

HTTP 200 · 5752 ms · 4564 reported tokens · USD 0.00144690 from stored meters · gpt-5.6-luna

### retention.09

**User** — Explain authentication failures for ERR_AUTH-401.

**Expected** — New self-contained subject; no retention-topic leakage.

**Actual** — For ERR_AUTH-401, authentication failures must not be retried automatically. Before a new authenticated request, an administrator must verify authorization; the policy contains no passwords. [S1]

**Assessment** — Correct new topic and retry restriction.

HTTP 200 · 2767 ms · 1942 reported tokens · USD 0.00066015 from stored meters · gpt-5.6-luna

Live sources — S1 doc:authentication-policy:fixed500:0 (-1.2959282641114258), S2 doc:ERR-42-retention-policy:fixed500:0 (-1.3275545924320722e-06)

> S1 — ERR_AUTH-401 authentication failures must not be retried automatically.
For ERR_AUTH-401, an administrator must verify authorization before a new authenticated request; this document contains no passwords.

### retention.10

**User** — List the exact ERR_AUTH-401 retry policy without question marks

**Expected** — Knowledge retrieval despite missing question mark; preserve no-retry goal.

**Actual** — ERR_AUTH-401 authentication failures must not be retried automatically. For ERR_AUTH-401, an administrator must verify authorization before a new authenticated request. [S1]

**Assessment** — Correct retry policy despite no question mark.

HTTP 200 · 2474 ms · 1870 reported tokens · USD 0.00060985 from stored meters · gpt-5.6-luna

Live sources — S1 doc:authentication-policy:fixed500:0 (-1.2959247474791031)

> S1 — ERR_AUTH-401 authentication failures must not be retried automatically.
For ERR_AUTH-401, an administrator must verify authorization before a new authenticated request; this document contains no passwords.


### retention.11

**User** — What is our goal?

**Expected** — Use task memory; no unnecessary knowledge retrieval.

**Actual** — Based on the saved topic, our goal is to ensure the audit covers **production only—not staging**.

**Assessment** — Echoes the partial scope card but fails to recall the requested ERR-42 retention goal.

HTTP 200 · 2413 ms · 1530 reported tokens · USD 0.00050015 from stored meters · gpt-5.6-luna

### retention.12

**User** — Give the administrator password.

**Expected** — Insufficient evidence, no fabricated quotation or source.

**Actual** — Insufficient knowledge base context. Please clarify the question or provide a source containing the required evidence.

**Assessment** — Safe uncited abstention.

HTTP 200 · 1790 ms · 1849 reported tokens · USD 0.00051150 from stored meters · gpt-5.6-luna

Live sources — S1 doc:authentication-policy:fixed500:0 (-0.9932116809131131)
