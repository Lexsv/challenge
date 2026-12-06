# Day 25 — focused R1–R3 development corrections

This cycle addresses exactly the three P2 findings supplied in the latest independent Code Review brief. Development verification is complete; it is not independent acceptance, Live QA, or release approval. The Developer skill was loaded and followed. Branch remains `d25`, HEAD `d3f98b00c095c7cf00f5a6ea6df5399def60332d`.

## Reproduction and resolution matrix

Before implementation, the review brief, `/private/tmp/d25-postlive-independent.mjs`, and its recorded results were inspected. The unchanged fixture was executed again against disposable databases and mocked providers. All three defect-confirmation probes reproduced the reported defects. These probes assert the **incorrect** behavior and are not product acceptance tests. Their original files remain untouched. Fresh output is `/private/tmp/d25-focused-corrections/before-probes.log`.

| Finding | Confirmed cause and original reproduction | Correction | Expected and observed development result | Evidence and status |
|---|---|---|---|---|
| R1 / P2 | The `covers … endsWith(evidence)` exception admitted `staging` from “Remember the audit covers production only, not staging.” The supplied HTTP probe committed the wrong scope and retained it after restart. | Reuse the existing scalar field labels and evidence checks to require the complete restriction declaration. A negated/excluded scalar cannot be supported by a suffix or by quoting the full clause while changing its meaning. Explicit legitimate negative declarations remain accepted. | Contradictory `staging` proposal returns 422 with memory unchanged; the full `production only, not staging` value returns 200 and persists. Existing unrelated facts/fields remain. All five original valid QA turns still return 200 with RAG enabled and survive restart. | 13 added deterministic mapper tests and two added HTTP tests; original two scenario tests retained. **Resolved in development.** Validation remains conservative: unsupported paraphrases require the existing clarification/repair path. |
| R2 / P2 | `memoryOnlyQuestion` rejected mixed intent correctly, but a second legacy `my constraints` expression overrode it. “Compare my constraints with cache expiry.” made zero retrieval calls. | Remove the duplicate memory/history fallback from `retrievalNeeded`. The existing shared helper is the sole memory-only decision; session RAG settings, tool-action routing and ordinary knowledge retrieval remain intact. | Both original comparison/compatibility questions retrieve with RAG enabled, retain selected memory and validate evidence citations. Memory/history-only questions and disabled RAG bypass retrieval; absent external evidence produces insufficient-information behavior without an answer-model request. | 12 added full orchestration tests covering original and alternative wording, absent evidence, disabled RAG, complete questions and contextual reconstruction. **Resolved in development.** The existing MVP intent heuristic and live reconstruction limitations remain. |
| R3 / P2 | Retry receipts updated `ctx.usageMeters` and persisted history without notifying the RAG collector before snapshots. The supplied 429→200 probe produced 100 session tokens but 50 response tokens. | Forward raw attempt receipts and enriched adapter receipts to the existing collector. Its request-ID maps deduplicate updates; answer-stage capture includes retries. Publish accounting through the existing disclosure boundary before immutable snapshots. Reset each retry to its initial meter so a request without a receipt cannot inherit prior usage. Cost precedence matches Session Stats, retaining actual/estimated flags on underlying meters. | Original retry: **100 total / 80 input / 20 output** in both session contribution and response accounting. Three reported attempts: 150 / 120 / 30. Known retry costs sum once; unknown usage/cost stays unknown and explicit zero remains zero. Failed/cancelled usage, persisted errors and successful snapshots survive restart. | Eight added HTTP scenarios and four added accounting tests; existing failure, cancellation, partial execution, deduplication and protected-content tests retained. **Resolved in development.** Historical records are not backfilled and unavailable provider receipts are not invented. |

## Architecture and exact correction scope

Four implementation files changed in this cycle:

- `src/memory-proposal-mapper.ts` — R1: complete restriction extraction through existing field labels; reject contradictory scalar evidence. No prompt-only workaround or transition bypass.
- `server/conversational-rag.mjs` — R2: remove competing memory-only condition. R3: include observed retry meters in answer/all-stage projections, publish updated safe snapshots, and align provider-receipt cost precedence with session accounting.
- `server/invariant-turn.mjs` — R3: connect durable transport and adapter metering to the existing RAG collector, including validation calls before final commitment.
- `server/execution-service.mjs` — R3: notify the collector about retained attempts and reset unknown retry usage before dispatch.

Three existing regression files were extended:

- `src/live-qa-contracts.test.ts` — 13 new R1 cases: valid complete restrictions, multiple included/excluded values, negative-only restrictions, prior-scope updates, unsupported/invented evidence, and unchanged unrelated fields. Existing version supersession tests remain.
- `server/conversational-rag.node-test.mjs` — 22 new cases: two R1, twelve R2 and eight R3. The disposable HTTP fixture gained an injected response interceptor; normal fixture behavior is preserved. Existing exact five-turn QA replay and disclosure cases remain unchanged.
- `server/turn-usage.node-test.mjs` — four new R3 cases for actual, estimated, unknown and zero pricing, duplicate receipts, immutable snapshots and content-free projections.

The only new repository file is this report. No new test file or dependency was required. The adjacent retry-reset and cost-precedence corrections directly prevent R3 projection inconsistencies; they are not separate features. No public API, database schema, provider architecture or reconstruction-prompt change was made. No extra model/classifier stage or LLM request was introduced.

## Security and preservation

The existing disclosure filter still controls every published diagnostic snapshot. Accounting receives numeric usage and existing meter metadata, never raw provider error bodies. The protected retry regression includes forbidden text in both source content and nested provider errors; returned/persisted history contains no protected phrase while all reported usage remains accounted for.

Passing regressions cover protected success/failure/cancellation paths, structured withholding, historical filtering, invariant enforcement, session isolation, deterministic backend tool authorization and stale grants. The two-provider authority and unsupported-provider rejection tests pass without any provider implementation changes. Shared retrieval settings, complete-question bypass and offline evaluation are unchanged.

The before/after hash audit confirms all four skills, previous QA evidence, corpus, expected evidence mappings and evaluation scoring remain unchanged. Credentials, existing databases/indexes, Project Rules and dependency follow-up were not edited. No dependencies were installed/upgraded. No paid provider requests were made.

## Executed development verification

| Run | Results |
|---|---|
| Original independent defect-confirmation fixture, before edits | 3 probes reproduced all 3 defects; not acceptance passes |
| Focused mapper/contracts | 17 passed, 0 failed |
| Initial full conversational regression run | 61 passed, 4 failed because the new test incorrectly counted running and final history events as duplicate receipts; assertion corrected to inspect terminal receipts and separately require the exact session request count |
| Retry HTTP rerun after correcting that assertion | 7 passed, 0 failed |
| Focused accounting/pricing | 8 passed, 0 failed |
| Final backend/security/provider/evaluation run | **163 passed, 0 failed, 0 skipped** |
| Final frontend/domain run | **23 files, 264 passed, 0 failed, 0 skipped** |
| Final retry run with additional persisted-error assertions | 8 passed, 0 failed |
| TypeScript | `pnpm typecheck` passed |
| Whitespace | `git diff --check` passed |
| Offline evaluation runner | Output equals the existing frozen `offline-results.json`; no ground-truth changes |

The final backend run covers `conversational-rag`, `turn-usage`, `active-providers`, `invariants`, `week4-execution`, `week4-tool-routing`, `memory-proposal-provider`, and `conversational-evaluation` Node test files. The final frontend run covers the mapper/contracts, memory extraction/preparation/session behavior, topic evidence/memory/semantic/lifecycle/persistence/HTTP flows, controlled transactions/orchestration, RAG UI, shared retrieval state, chat invariants, provider registry/routing/UI, and token billing/history/statistics.

The distinct final verification set has **427 passing cases**; focused reruns overlap it and must not be added to that total. There are 39 added regression cases. Full independent Code Review and Live QA were not repeated.

Offline corpus remains `day25-synthetic-v1`, Fixed Size 500 characters, zero overlap. Original incomplete-query evidence success is 0.7; fixed oracle reconstruction evidence success is 1.0. These are reproducible retrieval-fixture results, **not live semantic reconstruction accuracy**. Actual expiry-versus-capacity model quality remains unverified. OpenCode Console live verification remains blocked by the owner-confirmed expired token, which was not accessed or changed.

Logs, baseline hashes/inventory, offline output and runtime preservation evidence are under `/private/tmp/d25-focused-corrections/`. Temporary evidence may be cleaned by the operating system. Original independent evidence is preserved.

## Working-tree inventory

Identical conventions are used before and after: `git status --porcelain=v1` for tracked modifications/collapsed untracked entries, and `git status --porcelain=v1 --untracked-files=all` for expanded untracked files.

| Measure | Before | After |
|---|---:|---:|
| Modified tracked files | 85 | 85 |
| Collapsed untracked entries | 21 | 21 |
| Expanded untracked files | 159 | 160 |
| Staged paths | 0 | 0 |

All seven edited implementation/test files were already modified or untracked at the start. The report adds one expanded untracked file under the already untracked Day 25 documentation directory. The inventory includes all pre-existing work; it does not attribute that work to this cycle. No files were deleted, staged, committed, merged or pushed.

## Runtime handoff

After verification, only the Day 25 frontend/backend process was gracefully restarted (PID 44974 → **65458**) from the corrected d25 working tree. Frontend **http://127.0.0.1:15173** and backend `127.0.0.1:16354` are listening; health reports `ready`, application mode. Standard real-provider transports and the normal macOS credential adapter are active. No live provider completion or connection verification was requested. No mock verification server remains active on 15174.

The existing database `/private/tmp/d23-hybrid.e349FH/browser-data/ui.sqlite` and originals directory were retained. Record counts and identity/revision metadata matched before/after restart; secret/credential tables and values were excluded from inspection. Existing Qdrant on 16353 was not restarted. Runtime evidence is `restart-preservation.json` under the temporary evidence directory.

OpenCode Console still requires the owner to renew its expired token before live verification. Live semantic reconstruction quality remains unverified. Development work stops here; no independent review, Live QA, or release was initiated.
