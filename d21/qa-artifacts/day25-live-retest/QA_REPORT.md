# Day 25 independent live QA and AI evaluation

**QA FAILED.** Manual review of the evidence can proceed. The build is not ready for acceptance against the frozen conversation requirements. Live task updates failed in both languages, the English expiry-versus-capacity error reproduced, and two Russian follow-ups bypassed reconstruction.

Tested on December 5, 2026, on branch `d25` at HEAD `d3f98b00c095c7cf00f5a6ea6df5399def60332d` with the current uncommitted corrections, Node 26.13.0 and macOS arm64. The app at `http://127.0.0.1:15173` reported ready. Live turns used the current application backend, its standard secure provider adapter and real OpenAI `gpt-5.6-luna`. English and Russian used separate disposable SQLite databases with separate lexical indexes, and each conversation had its own new session. Each scenario ran sequentially within its session. Sessions ran concurrently. No fixture was added to the owner database. OpenCode Console was excluded because the owner reported an expired token.

The frozen English documents and conversations matched their initial checksums. The Russian corpus and scoring rules were hashed before dispatch and also matched afterward. Each Russian document formed one Fixed Size chunk of up to 500 characters, overlap 0. The four documents cover configuration, cache, environment differences, authentication and retry policies. Retrieval used lexical BM25, Top K 2, and Query Analysis off throughout. The original, actual-query and oracle comparisons replayed retrieval against the same SQLite corpus and document filters. For turns without a usable rewrite the actual-query replay used the original input. A replay can retrieve a chunk even when the live turn stops before retrieval.

| Independent execution | Passed | Failed | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Focused deterministic regression suite | 171 | 0 | 0 | 0 |
| Frozen English turns, semantic expectations | 16 | 8 | 0 | 0 |
| Russian turns, semantic expectations | 12 | 12 | 0 | 0 |
| Supplementary live R2 mixed question, end-to-end answer | 0 | 1 | 0 | 0 |
| Browser reopen, citations and narrow layout, one per Russian conversation | 2 | 0 | 0 | 0 |
| Isolated restart recovery, one per conversation | 4 | 0 | 0 | 0 |
| OpenCode Console live coverage | 0 | 0 | 0 | 1 |

Each conversation contains 12 user submissions. The extra R2 question followed the English cache conversation and is reported separately from the frozen 24 English turns. Overall, 39 of 49 submissions returned HTTP 200 and ten returned 422. Semantic scoring includes the intended answer, source support, response language and required memory changes. The deterministic suite uses synthetic provider fixtures for policy, retry and failure cases. It passed the independent checks for removed-provider rejection, protected content, structured withholding, cancellation diagnostics, and R1–R3. These checks do not establish all live-provider outcomes.

| Evaluation measure | English | Russian |
|---|---:|---:|
| Contextual turns | 10 | 10 |
| Correct semantic reconstructions | 8/10 | 5/10 |
| Original incomplete query retrieves all expected chunks | 7/10 | 5/10 |
| Actual query replay retrieves all expected chunks | 10/10 | 9/10 |
| Oracle query retrieves all expected chunks | 10/10 | 10/10 |
| Correct contextual answers | 8/10 | 8/10 |
| Exact displayed quotations | 17/17 | 18/18 |
| Displayed quotations support the actual answer claim | 16/17 | 18/18 |
| Initial goal and constraints persisted | 1/2 | 0/2 |
| Requirement updates persisted | 0/2 | 0/2 |
| Memory-only recall met the requested outcome | 1/2 | 0/2 |

Citation accuracy was assessed separately from answering the intended question. For example, a cache capacity quotation is literal and supports a capacity claim, yet fails an expiry question. In English cache.10 the quoted reset policy does not establish the claimed task version assignment or answer the temperature question. Russian ru-cache.11 withheld an unsupported price and supplied no citation, but used English. ru-auth.11 failed with 422 without inventing a token or citation. Neither Russian mixed turn answered the requested comparison, although both retrieved sources.

| Scenario | Input | Output | Total tokens | Requests | Est. USD | Median turn |
|---|---:|---:|---:|---:|---:|---:|
| English retention | 44,211 | 4,132 | 48,343 | 24 | 0.01401152 | 5.73 s |
| English cache, includes supplementary R2 | 62,540 | 5,867 | 68,407 | 31 | 0.02096851 | 5.59 s |
| Russian cache | 62,751 | 4,949 | 67,700 | 29 | 0.01824985 | 5.86 s |
| Russian authentication | 68,629 | 5,580 | 74,209 | 28 | 0.02287676 | 5.73 s |
| Total | 238,131 | 20,528 | 258,659 | 112 | 0.07610664 | — |

Costs use application-metered estimates. Actual billing was unavailable. Wall time is HTTP turn duration and ranged from 2.20 to 14.98 seconds. All 49 turn snapshots matched deduplicated request token and cost totals. The sums also matched Session Stats in all four sessions, including failed turns. No request in these sessions lacked reported input or output usage. Events, memory and usage matched across all four isolated restarts. English and Russian sessions remained separately scoped. The live run did not deliberately inject provider timeouts, cancellations or rate limits. Controlled retry and fault paths were exercised in the deterministic suite.

## R1–R3 and original failure replay

| Check | Independent result |
|---|---|
| R1, reject contradictory scope while allowing valid restrictions | Deterministic HTTP polarity, complete restriction and restart checks passed. The genuine live retention.08 production-only update nevertheless failed with 422 and no scope write. The reported reason was “Memory repair changed the proposed edits.” This is a live proposal/repair failure despite deterministic validator coverage. |
| R2, mixed retrieval and memory-only bypass | Deterministic mixed and memory-only cases passed. Live “Compare my constraints with cache expiry” retrieved two chunks, including the cache policy. The answer abstained after the initial cache task failed to persist. English cache.11 bypassed retrieval, but could not recall missing deployment constraints. Russian recall phrasing reveals separate routing failures. |
| R3, accounting equality and retry handling | Controlled one-retry, multiple-retry, cancellation and error scenarios passed. All real turn snapshots matched Session Stats contributions, including 422 turns. No forced live retry was used. |
| Five original valid turns | retention.09 authentication explanation, retention.10 retry listing and retention.12 safe abstention passed. retention.08 scope update failed. cache.08 returned HTTP 200 requesting clarification, with no updated version in memory. Result 3/5. |
| Expiry-versus-capacity | cache.04 gave 60 seconds. cache.05 reconstructed the next request as a capacity question and gave 1,000 entries. The correct source chunk was retrieved in both turns. |

## Confirmed findings

**D25-LIVE-01 — P2 — Live task capture and requirement updates fail.** Start a fresh session with the settings in `SCORING.md` and send ru-cache.01 or ru-auth.01 from the transcript. Expected a committed goal and constraint. Both returned 422 and persisted no initial task. Continue to ru-cache.08 or ru-auth.09 and the proposed restrictions also fail. In the frozen English run, cache.01 similarly failed and cache.08 requested a missing target. Retention's initial task did persist, yet retention.08 failed to save a valid scope update. Repeated failure occurs at the live proposal/repair boundary. The evidence does not establish which incompatible edit the model proposed. See the HTTP diagnostics and memory snapshots in the raw JSON, and `server/invariant-turn.mjs` and `src/memory-proposal-mapper.ts`.

**D25-LIVE-02 — P2 — Reconstruction confuses the latest attribute with an earlier one.** Replay cache.02–.05 in order after the initial task message. After “What about its expiry?” and the correct 60-second answer, “Explain that limit with the exact quotation” should resolve to expiry. Actual rewrite selected the capacity limit and the answer cited 1,000 entries. This reproduces the prior paid run. The Russian cache conversation also broadened the TTL setting into all cache settings and lost the TTL referent on the next turn. This is observed model quality under ambiguous contextual references. The chunk-level metric cannot distinguish facts in the same chunk. See `en-TRANSCRIPTS.md` and `ru-TRANSCRIPTS.md`.

**D25-LIVE-03 — P2 — Russian backward-reference routing skips reconstruction.** With prior token dialogue, submit “А сколько действует этот токен?” At the retry turn, submit “А какие между ними интервалы?” Expected contextual rewrite for token lifetime and retry delays respectively. Both live turns recorded `not_needed`. Both happened to answer correctly from retrieved text. `routing-probe.json` reproduces the classifier behavior without requests. The heuristic in `server/conversational-rag.mjs` misses these Russian forms, so grounding depends on lexical overlap or context available to the answer stage.

**D25-LIVE-04 — P2 — Russian task recall is routed as knowledge retrieval.** Submit the two .12 recall questions after their frozen scenarios. Expected session-memory routing and a safe clarification if task state is missing. Both return HTTP 422 with memory proposal validation errors. The local routing probe independently classifies both prompts as knowledge requests, while the English task-only control correctly bypasses retrieval. See `src/conversation-intent.ts`, `routing-probe.json` and the .12 diagnostics. Recall can fail even though the user never asked to modify memory.

**D25-LIVE-05 — P2 — A pending task update interferes with a later standalone knowledge answer.** Run the English cache scenario through .10. After .08 returned a target clarification and .09 failed with an ambiguous memory target, submit “Explain temperature -30 °C deployment limits.” Expected supported temperature and lower-temperature limits. Actual response assigned v2.5.0 to SKU-AB_42 and cited the reset-handling passage. The persisted result does not answer the requested question. See cache.08–.10 and their task and source snapshots. Observed once in this run. Exact internal routing cause requires investigation.

**D25-LIVE-06 — P3 — Russian fallback responses are in English.** Following the Russian cache dialogue, .06 returns an English clarification. .11 returns an English insufficient-evidence message for the unsupported price. Both should respond in Russian. The application fallback strings are English in `server/conversational-rag.mjs` and `server/knowledge-context.mjs`. This is distinct from the semantic failure of the .06 rewrite.

## Evidence and scope

- [Full Russian transcripts](ru-TRANSCRIPTS.md) and [full English transcripts](en-TRANSCRIPTS.md) include every user message, expected and actual answers, contextual rewrites, retrieved chunks and scores, citations, token counts, costs and durations. Raw records are in `ru-live.json` and `en-live.json`. `metrics.json`, `semantic-review.json` and `journal.jsonl` support reproduction.
- [Frozen Russian documents and test cases](ru-frozen.json) and [scoring rules](SCORING.md) record expectations set before execution.
- [Cache citation screenshot](ru-cache-citation.png), [authentication citation screenshot](ru-auth-citation.png), [cache narrow layout](ru-cache-narrow.png) and [browser checks](browser.json) show actual saved sessions reopened through an isolated Vite frontend. Citation tooltips opened the Chunks tab with quotation highlights. Both narrow layouts had no page overflow. No page exceptions or HTTP errors were captured. Browser writes were intercepted to keep the display checks read-only, including automatic provider verification. The live conversation submissions were through HTTP and were not video recorded.
- [Focused regression logs](regressions.log) contain the independent R1–R3, credential registry and security runs. The prior dependency advisory report remains outstanding and was not refreshed in this scope. No live external MCP or vector/hybrid reassessment was called for by the lexical comparison.
- The owner runtime remained on port 15173, PID 76150. Its database and configuration were not used for testing or restarted. Git before/after status matches, with the prior working-tree changes still present and an empty staged diff. QA added only files under the existing untracked `d21/qa-artifacts/` directory. Frozen assets and implementation files were preserved.
