# Day 25 correction report

All six confirmed review findings are resolved in this development cycle. Branch
`d25`; HEAD remains baseline `d3f98b00c095c7cf00f5a6ea6df5399def60332d`.
Existing working-tree changes and all four agent skills were preserved. No
staging, commits, merges, pushes, dependency changes or database migrations were
performed. Tests used synthetic data and mocked providers; no paid requests ran.

## Finding-by-finding resolution

Paths below are relative to `d21`.

| Finding | Root cause | Correction and modified files | Regression evidence | Status |
|---|---|---|---|---|
| F1 — P1 | Provisional RAG snapshots bypassed response disclosure rules on failure; durable completion persisted diagnostics directly; history filtering did not include RAG. | Added `server/invariant-disclosure.mjs`, reusing `redactValue`, contextual rule classification and memory-rule semantics. Applied at publication, durable failure persistence, HTTP diagnostics and loaded RAG history in `server/invariant-turn.mjs`, `chat-commands.mjs`, `execution-service.mjs`, `invariant-routes.mjs`, `session-invariants.mjs`. Unreviewed semantic payloads are withheld; numeric accounting is allowlisted. | `server/conversational-rag.node-test.mjs`: real disposable HTTP pipeline with `Never mention "30 days".`, synthetic retrieval, forced final assessment failure, success and cancellation. Checks HTTP response, raw persisted errors/events, reloaded errors and history. Nested values, unsafe keys, semantic withholding and malformed accounting are covered. | Resolved |
| F2 — P2 | Withholding replaced the structured RAG object with a string; late accounting dereferenced `result.stats`. | Explicit `result.withheld` envelope retains a structured result, empty sources and safe accounting. Late accounting reads the stable contract. `server/invariant-turn.mjs`, `invariant-disclosure.mjs`, `src/knowledge-rag-config.ts`, `knowledge-history-details.tsx`, `conversational-rag-details.tsx`. | HTTP tests with `Always mention VERIFIED.` and mocked noncompliant answers return 200/completed with the withheld response for both RAG and ordinary Chat. Existing invariant tests remain intact. | Resolved |
| F3 — P2 | Q&A and Chat owned independent retrieval state and persistence. | `src/knowledge-retrieval-state.ts` owns the shared persisted Week 5 configuration and effective request projection. `knowledge-base-answer.tsx` edits it; `conversational-rag-settings.tsx` consumes it. Session storage keeps only Enable RAG, Query Analysis and document IDs. No retrieval controls were added to Chat. | `knowledge-retrieval-state.test.ts`: subscriptions, all modes, strategy, K values, threshold, reload and unavailable/corrupt storage. Existing `knowledge-lexical-ui.test.tsx` and `knowledge-query-analysis.test.tsx` harnesses updated for `useSyncExternalStore`, without weakening assertions. Playwright verified actual requests and backend retrieval, navigation, reload, session selection state, and unchanged gear layout. | Resolved |
| F4 — P2 | Any pronoun triggered history reconstruction, even when the current message provided its own subject. | `server/conversational-rag.mjs` uses a small deterministic local-subject check before deciding that the first reference requires history. No extra model call or linguistic parser. | Tests cover the exact ERR-42 question, initial unresolved `How long does it last?`, the same question with prior context, and complete questions with internal references. Complete questions retrieve without reconstruction; incomplete questions clarify or reconstruct. | Resolved |
| F5 — P2 | Answer meters were wrapped only on retrieval; skipped embeddings remained unknown when conversation totals were combined. | `server/conversational-rag.mjs` shares `invokeAnswer` across retrieved/bypass completions, deduplicates meters by ID, records answer duration, initializes skipped embedding to zero, and leaves attempted/unpriced stages unknown. Late aggregate accounting remains separate from answer accounting. | Mocked RAG-off completion records 40 input, 10 output, 50 total, cost 0.002 and embedding cost 0; duplicate receipts do not double count. Unknown pricing stays null. Clarification skips answer and embedding at zero cost. | Resolved |
| F6 — P2 | Scenario prose lacked a fixed corpus, stable evidence/chunk mappings and executable scoring. | Extended `docs/day25/conversations.json` while preserving both 12-message / five-contextual-query scenarios. Added `docs/day25/evaluation/` corpus, version/hash manifest, source spans, expected standalone queries, stable evidence and chunk IDs, production FTS5 runner, scoring rules and offline results; added `server/conversational-evaluation.node-test.mjs`. | Repeated runs produce identical results despite fresh runtime IDs. Tests validate source hashes/spans/chunks, all ten contextual retrieval comparisons, 24 memory checkpoints, observed-vs-oracle retrieval, wrong citations, lost constraints and obsolete version goals. | Resolved |

## Architecture and execution flow

The existing Manager/memory preparation, RAG retrieval services, quotation validator,
provider adapters and durable journal remain authoritative. The correction adds a
small disclosure module at outbound boundaries and an injected diagnostic projector
on durable execution context; the execution service does not learn session-rule
internals. Both success and failure keep using the existing invariant mechanisms.
A withheld snapshot preserves its contract without exposing unreviewed content.

Q&A and Chat use one `useSyncExternalStore` store and one request projection. The
store uses `week5-retrieval-v1` localStorage; the per-session `d25-rag-*` entries
retain toggles and document selection. Existing legacy session retrieval fields
are ignored in favor of the shared authority. Cross-tab storage events refresh the
store, and unavailable storage retains usable in-memory state. Request payloads
freeze the effective configuration at submission.

No HTTP endpoint or database schema changed. Additive `result.withheld` is the
only new response diagnostic field. Existing JSON history remains readable. No
existing database, document, index or conversation history was migrated or erased.
Only the disposable verification database received synthetic test sessions/data.

## Development verification

| Check | Passed | Failed | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Full frontend, `pnpm test --maxWorkers=2` | 1663 | 0 | 0 | 0 |
| Broad backend: conversational, evaluation, invariant, Week 4 and knowledge suites | 481 | 0 | 2 | 0 |
| Final focused conversational + evaluation regressions after final guards | 40 | 0 | 0 | 0 |
| TypeScript, `pnpm typecheck` | 1 | 0 | 0 | 0 |
| Tracked + new-file whitespace checks | 1 | 0 | 0 | 0 |

These overlapping runs must not be summed as unique tests. The two backend skips
are opt-in live Qdrant physical removal/restoration and late-upsert repair tests;
no live vector database was exercised. Initial sandbox runs hit loopback EPERM;
reruns with loopback permission passed. The initial unrestricted full frontend
run also exposed stale hook harnesses and three timing failures under heavy
parallel load. The harnesses were updated, then all tests passed with two workers;
no timeouts, assertions or security checks were relaxed.

Logs remain at `/private/tmp/d25-frontend-tests-final.log`,
`/private/tmp/d25-backend-tests.log`, and `/private/tmp/d25-focused-final.log`.

## Browser evidence and runtime

Playwright used an isolated browser context and the disposable provider fixture.
It selected Hybrid / Fixed Size / vector K 7 / lexical K 6 / final K 4 / threshold
0.07 in Q&A, then verified the same values in Chat's actual POST request (HTTP
200). Reload preserved them. Enable RAG, Query Analysis and a one-document
selection persisted independently. Switching Q&A to Lexical / Structure-based /
K 8 changed Chat's next request, retained the document selection and sent a null
threshold. No Retrieval Settings controls appeared in the Chat gear menu.

At the final requested URL, an additional completed HTTP turn confirmed the
persisted backend snapshot used lexical retrieval, Structure-based chunks and
Top K 8, with an actual retrieved Structure-based source.

Screenshots:

- [Q&A shared retrieval settings](/private/tmp/d25-corrections-preview/qa-settings.png)
- [Chat gear menu](/private/tmp/d25-corrections-preview/chat-gear.png)
- [Completed Chat](/private/tmp/d25-corrections-preview/chat-completed.png)
- [Owner verification preview](/private/tmp/d25-corrections-preview/owner-verification.png)

The corrected app is running at **http://127.0.0.1:15173**, with backend
`http://127.0.0.1:16355`. This is explicitly a **mocked-provider preview**, using
`/private/tmp/d25-corrections-preview/data/synthetic.sqlite`; it cannot perform
paid model or embedding calls. Startup script:
`/private/tmp/d25-corrections-preview/server.mjs 15173`.

The previous real-provider preview process was idle (zero owned runs, running
queries and owned indexing jobs) and stopped gracefully to release port 15173.
Its database `/private/tmp/d23-hybrid.e349FH/browser-data/ui.sqlite`, source
documents and indexes were preserved. No production credential files were read.

## Evaluation evidence and limits

See [evaluation instructions](evaluation/README.md),
[manifest](evaluation/manifest.json), [scenarios](conversations.json), and
[offline results](evaluation/offline-results.json).

Original incomplete queries retrieved all expected evidence in 7/10 cases;
oracle standalone questions did so in 10/10. Macro recall was 0.75 vs 1.0;
macro evidence precision was approximately 0.238 vs 0.259. Production chunking
and lexical retrieval were exercised. Reconstruction was an oracle expectation;
actual model accuracy, semantic citation entailment and live vector/hybrid
performance remain unmeasured. Optional recorded observations support actual
reconstruction retrieval, citation correctness and goal/constraint retention.
Absent observations are null, not passing results.

Reference detection remains an MVP heuristic, not a universal multilingual
coreference resolver. Shared settings persistence is browser/origin-local rather
than account-wide. Broad live-provider and live-Qdrant verification is intentionally
outside this mocked, no-paid-request cycle.

## Dependency security

[Dependency advisory follow-up](dependency-advisories.md) records the review's
reported 10 advisories and the current audit's 15 entries, affected paths,
applicability, patched-version targets and release escalation criteria. The
critical installed packages are Tinypool (development/CI prototype-pollution
gadgets) and cross-spawn (Windows batch invocation). No exploitable critical path
was confirmed in this macOS application; this does not clear those dependencies
for release. A confirmed relevant critical exploit must block release and be
escalated. No uncontrolled upgrades were performed.

## Git state and scope

HEAD and branch are unchanged. The working tree remains dirty with the original
Day 25 changes plus the corrections and evaluation package; nothing is staged.
The four skill checksums match the pre-change values. New code modules are
`server/invariant-disclosure.mjs` and `src/knowledge-retrieval-state.ts`; new tests
are `server/conversational-evaluation.node-test.mjs` and
`src/knowledge-retrieval-state.test.ts`. Existing untracked conversational files
were extended, not replaced by a parallel implementation. The matrix identifies
all application/test paths modified in this cycle; the remaining original dirty
application files were preserved.

No deviation from the six correction objectives. Paid evaluation and live vector
verification remain explicitly unperformed. Development self-review and
verification are complete. No independent re-review or QA was initiated.
