# Day 28 final QA

**Verdict — BLOCKED.** The completed SSE, regression, and browser checks passed at the tested boundaries. Full acceptance remains blocked where the requested live matrix was unavailable or incomplete. The missing 16B model and live MCP coverage remain explicit exclusions. Model output failures are recorded separately.

The branch was **d28**, with HEAD **d8415d4606dc54267f830457371d926c3c173d39** and the approved SSE changes already in the working tree. The application ran on port 5185. QA reviewed the implementation, debugging, multi-session, original independent review, corrections and final independent review reports. The owner’s prior manual acceptance and the earlier 440 focused passes are separate from the results below.

## Independent technical verification

The original independent probe, assertion, and isolation fixtures were run locally and are outside the release.

Commands ran from the Day 21 project unless otherwise noted.

| Command | Result |
|---|---|
| pnpm test --maxWorkers=2 | **2,001 passed** across 209 frontend files. Zero failures and skips. |
| QDRANT_SYNC_TEST_URL= node --test --test-timeout=15000 --test-concurrency=3 server/*.node-test.mjs server/*-integration.mjs | **1,007 passed**, zero failed or cancelled, two opt-in skips. |
| QDRANT_SYNC_TEST_URL=http://127.0.0.1:50034 node --test --test-timeout=15000 --test-name-pattern='isolated Qdrant' server/knowledge-approval-sync.node-test.mjs | **Both opt-in tests passed** against a fresh loopback-only Qdrant v1.20.2 with no host mounts. Verified physical removal/reapproval and recovery from a late upsert. The fixture container was stopped afterward. |
| node probes.mjs; node assert-probes.mjs | **SSE-01, SSE-02, SSE-03 passed.** |
| ./node_modules/.bin/vitest run --config vitest.config.mjs | **One passed.** Original Engine cancellation and checkpoint assertion. |
| node --test --test-timeout=15000 isolation.node-test.mjs | **One passed.** Original independent two-session HTTP isolation fixture. |
| pnpm typecheck; pnpm build | Both exited 0. Vite retained its output-size warning. |
| ./.codex/codegraph status; ./.codex/codegraph explore 'streamFrames collectProviderStream mergeProviderUsageReceipt SessionChatView' | Project index current. Traced SSE reader, provider normalization, accounting and session ownership. |
| git diff --check; git diff --cached --check | Both exited 0 from the repository root. No staged paths. |

The two skipped backend cases were covered by the isolated rerun, yielding **1,009 distinct backend passes**. Full-suite coverage includes AI Configuration, profiles and restrictions, durable Chat and session state, memory and context, Knowledge Base and Q&A, Agent and experiment flows, tools and MCP, scheduled execution, usage, failure recovery, and isolation. The initial sandboxed Vite and backend launcher attempts were blocked by filesystem/listener protections. The authorized complete reruns above are the test counts of record. OpenCode fixtures ran as part of provider-independent regression coverage. No live OpenCode requests ran.

## SSE and browser behavior

| Check | Result and evidence |
|---|---|
| SSE-01 | Same-chunk cancellation emitted only the first allowed delta. No second delta or terminal usage escaped. The Engine stored its cancelled attempt consistently. |
| SSE-02 | Nested cached tokens stayed at 80, explicit zero cache writes survived and the synthetic receipt cost was USD 0.00016. |
| SSE-03 | Wrong MIME returned 502 and disposed of the upstream body. |
| Live Terra overlap | Two real application conversations each sent one POST. Their session/run IDs, monotonically increasing sequence numbers and attempt IDs matched their own streams. Preview markers and persisted answers remained isolated. A completed 8.2 seconds before B. |
| Desktop and mobile | Playwright measured a borderless 80% assistant container in both viewports. The desktop answer reopened as a table and fenced code. At 390 px, the wide table scrolled within its wrapper and the page width stayed at 390 px. The persisted transcript followed the bottom and allowed a manual scroll to top. Multiline Shift+Enter and a synthetic composing Enter were checked. |
| Mobile Stop and history | Stop during a separate Terra stream restored the draft, cleared the preview and generated no second POST. No message from the interrupted turn persisted. The earlier completed B response survived. The cancelled answer’s final token receipt was unavailable. |
| Buffered and streamed paths | Real OpenAI Responses SSE and native Ollama NDJSON ran in the benchmark. A separate Ollama 8B Q&A run through the live app emitted 11 text deltas and persisted a terminal receipt with 202 input and 12 output tokens. Real buffered schema requests and citation-backed Q&A ran through application routes. The full suites covered malformed frames, timeout, disconnection, bounded buffering, backpressure, and recovery with disposable fixtures. |
| Protected provisional content | Citation-backed Q&A and the Luna memory/tool turns emitted zero provisional text deltas. Qwen3 8B showed only ordinary user-facing answer text around the private memory stage. Original and permanent fixture assertions covered protected terms, internal proposals, thinking, malformed frames, unvalidated tool arguments and forbidden diagnostic fields. |
| Live Ollama overlap | The competing-load browser attempt admitted both sessions and showed independent activity. It did not reach preview before the test deadline. Terra supplied the independently verified live browser overlap. |
| Responsive details | Independent live evidence covers the measurements above. Composer hit-testing during streaming, terminal layout shift and native IME input remain unverified. Playwright separately confirmed RAG Off → On → Off when switching two scoped sessions. Their profile bindings stayed distinct. |

The Terra sessions were **D28 Final QA Terra — A** and **B**. They remain available in **Labs → Chat → Conversations**. Open A to see the table and code, and B to see the completed garden response. See the browser assertion receipt for session IDs. No video was recorded.

The local Playground run selected one synthetic qwen3:8b expert. The expert returned 4, the evaluator saved correct, and the two native receipts recorded 41/2 and 165/61 input/output tokens. An earlier harness closed Chrome before the run settled. Its persisted attempt stayed interrupted and inference was not restarted.

## Security and limitations

- No source or test edits were made. All writes used new synthetic QA sessions, new experiments, a synthetic profile or new history records from supported application workflows. The active assignment and existing Northline index were used without changing the provider or index configuration.
- Protected native memory data and credentials were excluded from evidence. The inspected streams showed withholding where protection applied. These scoped results are not an exhaustive security guarantee.
- The Ollama host may execute sequentially. Memory preparation can take measurable time before text is visible. Native queue position is unavailable, and provisional SSE is not replayed durably after reload.
- The live installed models match 4B and 8B. No requested 16B model was present, and 14.8B was not substituted. Native host hardware and electricity costs were not measured.
- Ollama and OpenAI differ in thinking controls and telemetry. Missing provider counts are unknown. The benchmark distinguishes HTTP delivery from terminal outcome, including terminal 422 carried over a 200 SSE response.
- Live MCP invocation was unavailable. Deterministic MCP authorization, discovery and execution fixtures passed. No claim of live MCP verification is made.
- Model-specific memory failures and output truncation are benchmark outcomes. See the benchmark report and run receipts. No confirmed application defect was established by the completed checks.

## Budget and acceptance

The owner approved 72 total paid requests and a USD 2 ceiling. Evidence accounts for 65 provider attempts, including 42 completed baseline/repeat requests. Known estimated usage cost was USD 0.067934 with one cancelled answer’s cost unknown. The Terra mobile Stop turn admitted one additional provider attempt beyond the planned 24 Terra requests because it ran both preparation and answer dispatch. The total remained below the approved 72-request ceiling. This QA scheduling mistake is separate from application behavior. The interrupted provider operation had no final cost receipt.

Port 5185 returned HTTP 200 at handoff. Active AI Configuration remained at revision 2. Final Git status was 44 modified tracked files, 88 expanded untracked paths and zero staged paths. The tracked change list matched the initial capture. QA added the three reports and sanitized evidence.

The completed SSE regression and browser results support continued owner review. Full acceptance remains blocked by the unavailable or incomplete coverage above. See the model comparison and demonstration guide for reproducible cases.

## Evidence

- [Benchmark report](llm-benchmark-report.md)
- [Owner demonstration](demo-scenario.md)
- [Static benchmark dashboard](day28-llm-benchmark.html)

Detailed run receipts and browser captures remain with the local QA evidence.
