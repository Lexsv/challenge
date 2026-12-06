# Day 25 final independent live QA

**QA FAILED.** The two Russian demonstrations are available for manual inspection and video recording. The build is not ready for manual acceptance. None of the four live conversations persisted its full initial goal and constraints. The English expiry question still produced a capacity answer after a correct TTL rewrite and successful retrieval.

Tested December 5, 2026 on `d25` at HEAD `d3f98b00c095c7cf00f5a6ea6df5399def60332d` with the current working-tree corrections. The running owner app on port 15173 used backend port 16354, PID 88660. Each of the 48 frozen inputs was submitted once through the product HTTP backend with real OpenAI `gpt-5.6-luna`. There were no additional live prompts. English conversations used an isolated SQLite database. Russian conversations used new demo sessions and four synthetic approved chunks on the running app as requested. OpenCode Console was excluded because the owner reported an expired token.

The previous scenarios, documents and scoring criteria were verified by checksum. Settings matched the previous evaluation: lexical BM25, Fixed Size 500 characters with zero overlap, Top K 2, Query Analysis off and explicit document scope. The three query variants were replayed against a controlled corpus with identical configuration and no extra provider calls. Server-side Russian retrieval was limited to the four demo documents. Its BM25 scores and secondary ranks can differ from isolated replay because the owner database includes other documents. Expected-chunk success matched between live and replay in both languages.

| Execution group | Passed | Failed | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Focused deterministic regressions | 190 | 0 | 0 | 0 |
| Frozen English turns, semantic criteria | 16 | 8 | 0 | 0 |
| Frozen Russian turns, semantic criteria | 11 | 13 | 0 | 0 |
| Demo reopen, citations and responsive layout | 2 | 0 | 0 | 0 |
| Persistence checks, one per scenario | 4 | 0 | 0 | 0 |
| OpenCode Console live coverage | 0 | 0 | 0 | 1 |

HTTP outcomes were 41 completed and seven 422 responses. HTTP completion alone does not establish semantic correctness. All four histories, memory snapshots and usage totals matched on reopen. English was additionally restarted on its disposable backend. The owner runtime was left running. Both Russian demos were reopened in Playwright and the quoted passages opened in the Chunks tab with highlights. Both narrow layouts fit the viewport, and the successful browser run had no page exceptions or HTTP errors. Initial screenshot automation needed a visible-heading locator because the app renders duplicate hidden navigation content. Browser writes were intercepted to keep verification read-only.

## Before and after

The baseline below is the previous Live QA’s same 48 frozen turns. Its extra supplementary R2 turn was excluded from comparable usage and counts.

| Metric | English before → after | Russian before → after |
|---|---:|---:|
| Frozen turns that met expectations | 16/24 → 16/24 | 12/24 → 11/24 |
| HTTP 200 | 21/24 → 20/24 | 17/24 → 21/24 |
| Correct contextual reconstruction | 8/10 → 9/10 | 5/10 → 5/10 |
| Original query retrieves all expected chunks | 7/10 → 7/10 | 5/10 → 5/10 |
| Actual query retrieves all expected chunks | 10/10 → 10/10 | 9/10 → 8/10 |
| Oracle retrieves all expected chunks | 10/10 → 10/10 | 10/10 → 10/10 |
| Correct contextual answer | 8/10 → 9/10 | 8/10 → 7/10 |
| Exact displayed quotations | 17/17 → 20/20 | 18/18 → 21/21 |
| Displayed quotations support the associated factual claim | 16/17 → 20/20 | 18/18 → 21/21 |
| Full initial goal and constraints persisted | 1/2 → 0/2 | 0/2 → 0/2 |
| Full requirement updates persisted | 0/2 → 0/2 | 0/2 → 0/2 |
| Memory-only recall met expectations | 1/2 → 0/2 | 0/2 → 0/2 |

Claim support measures the quoted factual claim. It does not certify that every sentence in the answer is supported or that the answer addresses the intended question. Russian auth.07 formed a quotation from nonadjacent source sentences. The validator rejected it and returned an insufficient-evidence answer. English cache.05 cited an exact capacity fact that did not answer the TTL question. Both unsupported Russian questions abstained without fabricated tokens, prices or citations, but the fallbacks were in English.

English cache.07 gave the correct latency/cache comparison from the documents even though no task card existed. Russian cache.09 compared environment defaults instead of applying the requested task scope. Russian auth.10 retrieved and summarized both policy sources and recalled testing scope, but inferred that the policies do not apply in production. The task only restricted what was under review. Russian auth.09 did save a testing scope in a generic “Проверка” card, but the authentication goal and original 401 constraint were absent. This is a partial write, not a successful requirement update.

| Scenario | Input | Output | Total | Requests | Est. USD | Median HTTP duration |
|---|---:|---:|---:|---:|---:|---:|
| English retention | 32,862 | 3,017 | 35,879 | 20 | 0.01054546 | 3.80 s |
| English cache | 41,031 | 4,711 | 45,742 | 23 | 0.01501077 | 4.90 s |
| Russian cache | 36,829 | 3,530 | 40,359 | 20 | 0.01326000 | 4.00 s |
| Russian authentication | 28,365 | 2,918 | 31,283 | 16 | 0.00887352 | 3.19 s |
| Total | 139,087 | 14,176 | 153,263 | 79 | 0.04768975 | — |

Comparable prior usage was 253,835 tokens and USD 0.07460929, versus 153,263 and USD 0.04768975 now. These are application estimates, not billing records. Each of 48 response snapshots matched deduplicated persisted token and cost sums, including errors. The sums also matched Session Stats across all four sessions. The current run used fewer tokens and calls, alongside failed task initialization and incomplete workflows. This run does not establish a cost improvement for equivalent successful work.

## Confirmed findings

1. **D25-FINAL-01 · P2 · Valid live task initialization is rejected.** In a new Week 5 session with the frozen scenario scope, send the first frozen prompt of each conversation. All four return 422, with no initial task persisted. Three returned “Unsupported field evidence” and Russian cache returned “Memory repair changed the proposed edits.” Expected a durable goal and all declared constraints. Subsequent retention.08 and ru-cache.08 failed with 422, cache.08 asked for a target, and ru-auth.09 created only a generic testing card. The four final recall turns could not reproduce their full expected task state. Evidence is in the transcripts and [filtered diagnostics](filtered-diagnostics.json). The observed failure is at the model proposal and validation boundary in `server/invariant-turn.mjs` and `src/memory-proposal-mapper.ts`. Raw provisional proposals were not exposed by the application, so the precise rejected field is unverified.
2. **D25-FINAL-02 · P2 · Correct TTL reconstruction still yields the wrong answer.** Replay cache.02–.05 in order. At cache.04 the answer establishes 60-second expiry. At cache.05 “Explain that limit with the exact quotation” reconstructs as a request for the 60-second cache-entry expiry, and the expected cache document is retrieved. Actual answer is “The cache can hold 1000 entries. [S1]” with a valid capacity quotation. Expected exact expiry quotation. This repeats the prior wrong answer, but the failure now occurs after successful reconstruction and retrieval. See [English transcript](en-TRANSCRIPTS.md). The evidence identifies an answer-grounding or intent-following failure in the observed run and does not establish a deterministic code defect.
3. **D25-FINAL-03 · P2 · Common Russian contextual phrases bypass reconstruction.** With established token and retry context, submit ru-auth.03 “А сколько действует этот токен?” and ru-auth.08 “А какие между ними интервалы?” Both show `not_needed` with the original query, despite their backward references. Expected standalone token-lifetime and retry-interval questions. Correct live answers happened because the relevant chunk still surfaced. Both bypasses reproduce the previous live run. See [Russian transcript](ru-TRANSCRIPTS.md) and `server/conversational-rag.mjs` contextual routing.
4. **D25-FINAL-04 · P2 · A pending update interferes with a new knowledge request.** After cache.08 asks to clarify a version update target, submit cache.09, the standalone request to find “connection reset” handling with delay <30ms. Expected a grounded lookup. Actual HTTP 422 “The memory target is ambiguous.” The following temperature request recovered and answered correctly, improving on the prior run. See the English transcript and filtered extraction meters. The result demonstrates that the pending clarification can block a valid topic change.
5. **D25-FINAL-05 · P3 · Russian clarification and insufficient-evidence text falls back to English.** In the Russian cache dialogue, ru-cache.06–.07 produce “Please clarify what your question refers to.” The answer to ru-cache.11 and ru-auth.11 is an English insufficient-evidence fallback. Expected Russian responses. The English fallback occurs even with clear Russian dialogue context and repeats the prior localization defect. See the Russian transcript and the clarification and insufficient-evidence strings in `server/conversational-rag.mjs` and `server/knowledge-context.mjs`.

The partial Russian auth.09 update and auth.10 environment-policy inference are recorded as outcome failures. The evaluation did not repeat stochastic model calls to estimate their recurrence rate.

## Regression and security evidence

The focused tests include all four frozen scenario fixtures using controlled providers, contradictory goal/scope initialization, state preservation, removed-provider rejection, protected success/failure/cancellation paths, diagnostic disclosure and retry accounting. All 190 passed independently. The five original known memory/problem turns pass 3/5 live. Retention .09, .10 and .12 behave as expected. Retention .08 and cache .08 do not make the expected updates. The 422 artifacts expose allowlisted validation labels and typed extraction counts/costs. No provisional model text was added to those diagnostics. The two language corpora, separate session histories and no-fabricated-secret outcomes were verified live. Provider timeout and disclosure fault injection were covered with controlled providers. No paid security fault was induced. Recorded live browser evidence is screenshots of the saved conversations. No new video was generated.

## Demo location and acceptance

Open [the running Day 25 app](http://127.0.0.1:15173), then go to **Labs → Week 5 → Chat → Sessions** and select:

| Saved demo | Session ID | Evidence |
|---|---|---|
| **Day 25 Final QA RU — Кеш и окружения** | `2d7820cd-0fa2-4371-a174-fb9c55a2bf57` | [Chat](ru-cache-chat.png) · [Citation](ru-cache-citation.png) |
| **Day 25 Final QA RU — Аутентификация и повторы** | `5d87a7e2-9126-4193-bbd8-f05f79893520` | [Chat](ru-auth-chat.png) · [Citation](ru-auth-citation.png) |

The four documents are listed under Documents with the prefix **Day25 Final QA RU -** and names `cache.txt`, `environments.txt`, `auth.txt` and `retry.txt`. Both demos used these four approved chunks. Open any saved citation to see the actual source. For new messages in another browser, configure lexical search, Fixed Size and Top K 2 in Q&A and enable RAG in the session gear, with Query Analysis off and those four documents selected. The existing history and citations are server-persisted. Future composer preferences are browser-local. Failed submissions and their expected outcomes are preserved in the transcripts, including cases where no assistant answer committed.

Saved artifacts under `d21/qa-artifacts/day25-final-live/`: [English transcript](en-TRANSCRIPTS.md), [Russian transcript](ru-TRANSCRIPTS.md), [metrics](metrics.json), [browser evidence](browser.json), [safe extraction and validation diagnostics](filtered-diagnostics.json), [regression log](regressions.log), and raw synthetic-session HTTP and persistence evidence in `en-live.json` and `ru-live.json`. The Markdown transcripts include all submitted inputs, expected and actual answers, rewrites, comparison scores, citations, usage and latency.

The working tree remains on `d25` with its prior changes. QA added only evidence under the existing untracked artifacts directory and the requested demo fixtures on the running app. No implementation files or frozen inputs changed. No staged changes, commits, merges or pushes were made. Existing sessions and documents were outside the write scope.
