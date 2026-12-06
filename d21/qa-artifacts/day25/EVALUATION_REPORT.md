# Live comparative evaluation

**Both prepared 12-message scenarios were executed once, including all ten contextual questions.** Provider/requested/returned model: OpenAI / `gpt-5.6-luna`. No OpenCode Go call occurred. Console live evaluation was blocked by HTTP 402. The existing synthetic corpus is `day25-synthetic-v1`; document hashes, Unicode offsets and stable chunk/evidence mappings were verified. The scenario definitions and expectations were frozen before execution in `TEST_PLAN.md` and the existing manifest.

Actual application UI submissions used Fixed Size chunks, size 500, overlap 0, lexical Top K 2, Query Analysis off, scenario-specific documents, and the existing task-memory mechanism. No task-memory state was manually seeded. Original/oracle/actual-query replay comparisons used an identical isolated corpus and retrieval configuration. Live BM25 scores can differ from isolated replay scores because the real SQLite FTS corpus also contains existing documents; document filtering limits returned sources but global term statistics still differ. All three comparative replay modes share the same corpus; live scores and chunk IDs are retained separately.

| Measure | Original incomplete | Actual LLM query | Oracle standalone |
|---|---:|---:|---:|
| All expected evidence retrieved | 70% | 100% | 100% |
| Macro evidence recall | 75% | 100% | 100% |
| Macro evidence precision | 23.76% | 20.57% | 25.90% |

Actual semantic reconstruction success is **9/10 (90%)**, not 100%. All expected evidence fits into four large chunks, so the cache.05 wrong query can retrieve the right chunk while selecting the wrong fact. Retrieval success is therefore not proof of reconstruction or answer quality.

| ID | Original question | Actual reconstruction | Semantic result |
|---|---|---|---|
| retention.03 | How long must those logs remain available? | How long must ERR-42 production logs remain available after closure? | PASS |
| retention.04 | And after closure? | How long must ERR-42 logs remain available after closure? | PASS |
| retention.05 | Quote its exact requirement. | Quote the exact requirement for ERR-42 production-log availability after closure. | PASS |
| retention.06 | What about its exception for archived records? | What is ERR-42’s exception for archived records regarding log retention after closure? | PASS |
| retention.07 | Does that change the audit conclusion? | Does the exception allowing archived ERR-42 records to be kept offline—provided an audit copy remains available for 30 days after closure—change the audit conclusion that compliance requires demonstrating production-log availability and that archive status alone is insufficient? | PASS |
| cache.03 | How many entries can it hold? | How many cache entries can SKU-AB_42 v2.4.0 hold? | PASS |
| cache.04 | What about its expiry? | What is the cache entry expiration time for SKU-AB_42 v2.4.0? | PASS |
| cache.05 | Explain that limit with the exact quotation. | Explain the cache-entry limit for SKU-AB_42 v2.4.0 and include the exact quotation: “SKU-AB_42 v2.4.0 can hold 1000 cache entries.” | FAIL: capacity substituted for expiry |
| cache.06 | And if it overflows? | What happens when the cache for SKU-AB_42 v2.4.0 overflows? | PASS |
| cache.07 | Compare those rules with my deployment goal. | Compare the rules in the selected task record—deploy SKU-AB_42 v2.4.0, maintain latency under 30 ms, and never cache authentication errors—with my deployment goal. | PASS |

Expected standalone questions, selected conversation context, expected evidence IDs, retrieved chunk text/IDs/scores, quotations, actual answers, memory snapshots, model identifiers, request meters, per-turn latency and stage accounting are in `evaluation-results.json`; raw HTTP outcomes/events are in `live-retention.json` and `live-cache.json`.

Of 24 user turns, 19 returned completed HTTP 200 and five returned HTTP 422. Against frozen semantic expectations, 17 pass and seven fail: five memory-validation failures, cache.05 wrong antecedent, and cache.11 failed task-memory recall. All ten contextual turns completed. Their displayed quotations were exact and supported their stated answer claims (100% literal and claim-support accuracy); only 90% of contextual answers addressed the intended question. No fabricated citation was accepted as a valid source. cache.11's unsupported quotation was rejected and replaced by insufficient-evidence text. cache.12 appropriately abstained on unsupported future pricing; retention.12 failed before a committed answer.

Both initial goals and constraints were retained for all ten contextual turns (100%). Across all 24 turns, current goal retention was 19/24 (79.17%); all expected constraints were retained in 19/24 turns, with 36/41 individual constraints retained (87.80%). Both requirement updates failed (0/2): production-only scope was not saved, and v2.5.0 did not replace v2.4.0. Memory-recall questions passed 1/2. These are semantic assessments of active task records/facts against each message's frozen expectations; exact wording equality was not required.

## Usage, latency and cost

Unique persisted model requests: 49. Deduplication uses request meter ID and its final update, avoiding running/completed double counting. Persisted totals: 91,180 input + 7,124 output = 98,304 tokens. Failed-turn diagnostics add 32,302 input + 3,828 output = 36,130 tokens. **Total reported evaluation usage: 123,482 input + 10,952 output = 134,434 tokens.** Failed-turn per-request meters/cost details are not preserved in Session Stats (D25-QA-05).

Captured application-price estimates sum to **$0.03099735** for persisted requests. Using the captured uncached rates ($0.20/M input, $1.20/M output) for failed-turn aggregate tokens adds an illustrative **$0.011054**, yielding an approximate evaluation total of **$0.04205135**. Failed-call cache-read/write details are unavailable, so this is an assumption-based estimate, not a billing receipt or exact total. The captured price table is dated 2026-11-26 and was not independently repriced. Actual billed cost is unknown.

Separate authorized integration checks cost an application-estimated $0.00057192, including embedding verification/indexing and five answer/threshold/bypass requests. Live security failure usage is partly available (7,274 tokens in one persisted error); its complete cost is unknown. Provider verification, including Console 402 responses, did not supply billing receipts. Therefore the entire QA session's exact cost cannot be established.

Observed turn latency ranged from 5.215s to 15.973s; individual measurements include HTTP turn completion and history/memory fetches, and are recorded per turn. Stage/model latency remains in raw diagnostics. No full evaluation was rerun; early browser setup failures occurred before sending any evaluation message.

Both recordings cover all 12 submissions, including failures. Video files are listed in `videos/manifest.json`: retention 2m14.84s, cache 2m14.60s, 1560×1100. Metadata and decoded frames at 30s and 110s were verified and visually inspected. Bundled FFmpeg lacks a null-output muxer, so a full decode-to-null attempt was unavailable; successful sampled-frame decoding and browser recording completion establish usable evidence. Setup-only failed recordings remain in the same directories and are not the designated demonstration files.
