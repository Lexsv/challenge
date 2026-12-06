# Day 25 final live QA and educational MVP submission assessment

**QA FAILED against the frozen criteria. Educational submission assessment: suitable for a bounded demonstration with the documented limitations.** The live run met 35 of 48 turn expectations. The English TTL correction passed, and both Russian demos are saved and verified. Within tested scope, there was no blocking security, durable data-integrity, or deterministic core RAG defect. Task Memory failures remain accepted Technical Debt and are included in the strict failure count. This assessment does not establish production readiness.

December 6, 2026. Branch `d25`, HEAD `d3f98b00c095c7cf00f5a6ea6df5399def60332d`, with the pre-existing working tree. All three reviewed RAG source/test hashes matched the independent review inventory. Node v26.13.0, macOS arm64. The running app on port 15173, PID 10023, served the Russian sessions. The English conversations used the same current product backend on disposable SQLite infrastructure. The reference documents were the [independent review](/private/tmp/d25-final-rag-review/report.md), [development report](/private/tmp/d25-final-rag/report.md), [Task Memory Technical Debt](/Users/lex/challenge-main-release/d21/docs/day25/task-memory-technical-debt.md) and [previous live report](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-final-live/QA_REPORT.md). The reference test counts were not added to this run's results.

Exactly 48 unique frozen prompts were submitted once to real OpenAI, requested and returned model `gpt-5.6-luna`. No paid reruns, additional prompts, or manual memory repair. English and Russian each used two empty sessions. Frozen inputs, corpus and criteria matched their checksums. Configuration was lexical BM25, Fixed Size 500 characters, zero overlap, Top K 2, Query Analysis off and explicit document scope. The Russian live sessions reused the four existing synthetic documents and their approved chunks after checking their content hashes, batch settings and active approval. Comparative lexical replay used a controlled corpus and the same settings for all three query variants. Actual-query replay uses the original text when no rewrite occurred. Owner SQLite BM25 scores and secondary ranks can differ from isolated replay because the owner corpus contains additional documents. Expected-chunk hits matched between current live and comparative replay.

| Independently executed group | Passed | Failed | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Frozen English turns | 18 | 6 | 0 | 0 |
| Frozen Russian turns | 17 | 7 | 0 | 0 |
| Focused controlled-provider regressions | 257 | 0 | 0 | 0 |
| Persistence by conversation | 4 | 0 | 0 | 0 |
| Browser demonstration reopen and citation navigation | 2 | 0 | 0 | 0 |
| OpenCode Console live | 0 | 0 | 0 | 1 |

There were 45 HTTP 200 responses and three HTTP 422 responses, all on writes with captured application validation explanations. No 5xx responses. English history, memory and usage matched after an isolated backend restart. Russian history, memory and usage matched on fresh fetch, and both sessions reopened in the live browser.

## Comparative metrics

| Frozen measure | English before → after | Russian before → after |
|---|---:|---:|
| Turn expectations met | 16/24 → 18/24 | 11/24 → 17/24 |
| HTTP 200 | 20/24 → 22/24 | 21/24 → 23/24 |
| Correct contextual reconstruction | 9/10 → 10/10 | 5/10 → 7/10 |
| Expected chunks, original query | 7/10 → 7/10 | 5/10 → 5/10 |
| Expected chunks, actual query | 10/10 → 10/10 | 8/10 → 8/10 |
| Expected chunks, oracle query | 10/10 → 10/10 | 10/10 → 10/10 |
| Correct contextual answer | 9/10 → 10/10 | 7/10 → 7/10 |
| Displayed quotations exact and supporting their associated claim | 20/20 → 19/19 | 21/21 → 15/15 |
| Contextual turns with a verified quotation for the intended attribute | 9/10 → 10/10 | 7/10 → 6/10 |
| Full initial goal and constraints | 0/2 → 1/2 | 0/2 → 2/2 |
| Full post-update state | 0/2 → 0/2 | 0/2 → 1/2 |
| Correct recall of intended final task | 0/2 → 0/2 | 0/2 → 1/2 |

Quotation support is assessed against the associated factual claim. A literal citation can support an incidental fact rather than the requested attribute. The target-attribute row is a diagnostic separate from the frozen answer and reconstruction scores. Russian cache.05 states TTL correctly, but the cache-settings quotation was rejected and the verified environment quotation does not establish TTL. Russian cache.10 states the correct Authorization header and references S1, but the snapshot has no separate verified quotation. Russian auth.07 retrieved the right retry chunk and rejected the model's non-verbatim merged quotation. Russian answers and ordinary clarifications were in Russian, including both insufficient-evidence examples and the refused retry quote. The separate Task Memory 422 for ru-cache.08 still surfaced an English error.

**TTL regression passed.** At cache.05 the previous run correctly rewrote the question but answered “The cache can hold 1000 entries.” The new rewrite targeted cache expiry, the cache chunk was retrieved, and the visible answer gave 60 seconds. Its confirmed S1 quotation was “SKU-AB_42 v2.4.0 cache entries expire after 60 seconds.” The answer sentence paraphrases the source, with the exact quote in citation evidence. Both Russian token-lifetime and retry-interval follow-ups invoked a correct rewrite and answered from the relevant sources.

| Scenario | Input tokens | Output tokens | Total tokens | Provider requests | Estimated USD | Median duration |
|---|---:|---:|---:|---:|---:|---:|
| English retention | 31,937 | 2,840 | 34,777 | 20 | 0.01026838 | 4.02 s |
| English cache | 37,822 | 5,025 | 42,847 | 20 | 0.01487255 | 3.83 s |
| Russian cache | 38,140 | 3,084 | 41,224 | 18 | 0.01248328 | 3.76 s |
| Russian authentication | 37,714 | 3,133 | 40,847 | 18 | 0.01292205 | 4.41 s |
| Total | 145,613 | 14,082 | 159,695 | 76 | 0.05054626 | 4.02 s |

Previous comparable run: 153,263 tokens, 79 requests, estimated USD 0.04768975 and median 3.846 s. Current range was 1.694–18.385 s. Costs are application estimates and no actual billing receipts were available. All 48 accounting snapshots matched the de-duplicated provider meters, including failed turns, and all four session totals reconciled.

## Security, integrity and known Technical Debt

- **No blocking finding in exercised scope.** All 40 non-write turns preserved committed task cards and facts. The three rejected writes made no durable task change. The eight declared write turns included five commits, one of which was a partial retention scope card. The password and current-token questions produced no fabricated credential or source citation. Both older demos retained their exact history and memory fingerprints. Existing source documents remained ready, with unchanged corpus hashes. No credentials were changed.
- **Controlled boundaries independently passed.** The 257 focused tests include captured TTL answer handoff, localized fallbacks, pending-write authorization, contradictory goal and scope validation, rollback and restart, protected HTTP/persisted/success/failure/cancellation diagnostics, unsupported-provider rejection and retry/usage accounting. Paid calls were limited to the frozen turns. Fault injection and unauthorized-write proposal tests used disposable controlled-provider fixtures. This is bounded evidence, without a new external MCP or live Qdrant cycle. OpenCode Console was excluded because of the reported expired token.
- **D25-MVP-01 · P2 functional, accepted Task Memory Technical Debt.** Replay the exact frozen first retention prompt from empty memory and the v2.5.0 and testing-only updates after the respective initializations. Retention.01, cache.08 and ru-cache.08 rejected valid intents with a source/evidence rejection followed by repair-authority rejection. Cache and Russian cache kept their old values. Retention.08 added production scope to a generic task instead of preserving the missing original goal and constraint. Retention.11 recalled only that partial scope. Cache.11 and ru-cache.12 faithfully echoed stale values, so fail expected recall. Russian authentication initialized, retained its 401 restriction through the testing update and recalled both in Russian. See exact inputs, snapshots and filtered proposals in the transcripts and memory evidence. Relevant components are `src/session-memory.ts` and `src/memory-proposal-mapper.ts`.
- **D25-MVP-02 · P2 frozen semantic gap, non-blocking for this educational demo.** Replay the Russian cache chain .02–.07. The answer at .05 contains the requested TTL value, but the rewrite broadens TTL into all cache configuration and the specific quotation fails literal validation. The .06 and .07 next turns ask for clarification rather than giving the TTL increase consequence and its source. The oracle retrieves the expected chunk in both cases. This repeats a chain-level weakness in the prior live run. Evidence is in the Russian transcript and RAG snapshots. The experiment does not establish that any one deterministic classifier alone caused the sequence.
- **D25-MVP-03 · P3 non-blocking answer and citation limitation.** In English cache.09 and Russian auth.07, the expected response should cite the retrieved operating rule. The live model did not deliver a verified quotation for the answer, so the app withheld it. Russian auth.07 repeats a non-verbatim source merge already observed in the previous run. The guard rejected the merged quotation and responded in Russian. English cache.09 recovered from the prior memory error and made no memory write, but still missed the expected supported answer. Both fail the strict score. Evidence is the corresponding complete transcript and actual response/source validation objects.

The core educational workflow was demonstrated with successful English TTL grounding, Russian reconstruction and localized abstention, source inspection, and durable sessions. The score remains failed because several required interactions are incomplete. Use the saved demos with the report's caveats for educational submission. RAG and memory semantic accuracy should be reported with these measurements and scope.

## Demonstration sessions

Open [the running Day 25 app](http://127.0.0.1:15173) and go to **Labs → Week 5 → Chat → Sessions**.

| Name | Exact session ID | Browser evidence |
|---|---|---|
| **Day 25 Educational MVP RU — Кеш и окружения** | `22dcd333-5093-4b86-9942-cd77251f89ed` | [Chat screenshot](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-chat.png) · [Citation screenshot](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-citation.png) |
| **Day 25 Educational MVP RU — Аутентификация и повторы** | `2aa4ee00-7532-44b6-8001-81eadcfd4106` | [Chat screenshot](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-chat.png) · [Citation screenshot](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-citation.png) |

In each session, choose a verified citation to open the matching source chunk. Playwright observed the **Chunks** tab selected, correct document titles, highlighted text, no horizontal overflow at 480 px, and no JavaScript page exceptions or HTTP errors during the browser check. The existing four documents use the prefix **Day25 Final QA RU -** and names cache.txt, environments.txt, auth.txt and retry.txt. The server retains history and citations. If sending new messages, use lexical Fixed Size, Top K 2 in Q&A and enable RAG in the Chat gear, with Query Analysis off and those four documents selected. Browser-local settings vary by browser. No video was recorded in this turn.

The app remains running on port 15173. The branch and HEAD are unchanged, the staged diff is empty, and before/after Git status matches at the collapsed artifact directory level. Only QA evidence and the two requested synthetic demo sessions were added. The exact approved documents were reused.

## Complete generated artifact inventory

- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/QA_REPORT.md` · [QA_REPORT.md](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/QA_REPORT.md)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/SCORING.md` · [SCORING.md](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/SCORING.md)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/browser.json` · [browser.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/browser.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/browser.mjs` · [browser.mjs](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/browser.mjs)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/diagnostics.py` · [diagnostics.py](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/diagnostics.py)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/en-TRANSCRIPTS.md` · [en-TRANSCRIPTS.md](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/en-TRANSCRIPTS.md)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/en-live.json` · [en-live.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/en-live.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/filtered-diagnostics.json` · [filtered-diagnostics.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/filtered-diagnostics.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/frozen.sha256` · [frozen.sha256](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/frozen.sha256)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/git-after.txt` · [git-after.txt](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/git-after.txt)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/git-before.txt` · [git-before.txt](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/git-before.txt)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/inspect.py` · [inspect.py](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/inspect.py)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/journal.jsonl` · [journal.jsonl](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/journal.jsonl)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/memory-evidence.json` · [memory-evidence.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/memory-evidence.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/memory-evidence.mjs` · [memory-evidence.mjs](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/memory-evidence.mjs)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/metrics.json` · [metrics.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/metrics.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/preservation.json` · [preservation.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/preservation.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/preservation.mjs` · [preservation.mjs](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/preservation.mjs)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/providers.png` · [providers.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/providers.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/regressions.log` · [regressions.log](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/regressions.log)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/report-data.py` · [report-data.py](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/report-data.py)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-TRANSCRIPTS.md` · [ru-TRANSCRIPTS.md](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-TRANSCRIPTS.md)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-chat.png` · [ru-auth-chat.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-chat.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-citation.png` · [ru-auth-citation.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-citation.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-narrow.png` · [ru-auth-narrow.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-narrow.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-settings.png` · [ru-auth-settings.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-auth-settings.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-chat.png` · [ru-cache-chat.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-chat.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-citation.png` · [ru-cache-citation.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-citation.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-narrow.png` · [ru-cache-narrow.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-narrow.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-settings.png` · [ru-cache-settings.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-cache-settings.png)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-frozen.json` · [ru-frozen.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-frozen.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-live.json` · [ru-live.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/ru-live.json)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/run.mjs` · [run.mjs](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/run.mjs)
- `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/semantic-review.json` · [semantic-review.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-educational-mvp/semantic-review.json)
