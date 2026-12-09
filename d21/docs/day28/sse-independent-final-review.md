# Day 28 — Independent SSE re-review

## Verdict: APPROVED — READY FOR QA

Reviewed 2026-12-09 against branch `d28`, HEAD and approved baseline `d8415d4606dc54267f830457371d926c3c173d39`.

**SSE-01, SSE-02 and SSE-03 are VERIFIED RESOLVED.** The unchanged original Engine correctness test now passes. The original probes independently demonstrate cancellation before buffered completion, preservation of nested billing counters with cost exactly `0.00016`, and cancellation of the rejected upstream body. All **440 focused tests passed**, with zero failures, cancellations or skips in the completed runs. No new confirmed security, persistence or architectural regression was found within this correction scope.

This is approval to proceed to final QA, not a statement that live providers or all browser timing scenarios have been verified. No fixes or final QA were initiated.

## Scope and method

Loaded the Code Reviewer skill including its mandatory Security Review and applicable `AGENTS.md`. Read the original independent review and `docs/day28/sse-review-corrections-report.md`. Used CodeGraph's documented CLI fallback because no CodeGraph MCP tool was available, synchronized the project index, explored the affected symbols and checked critical details against source. The `d21` index reports current: 652 files, 11,177 nodes and 38,792 edges. A status command initially executed from the repository root referred to the uninitialized parent project; the subsequent command in `d21` verified the correct index.

Compared the 691-file hash inventory retained from the original review. Exactly seven existing source/type/test files differ:

- `src/stream-frames.ts`
- `src/provider-stream.ts`
- `src/provider-stream.test.ts`
- `src/engine.ts`
- `src/experiment-persistence.test.ts`
- `server/provider-usage.mjs`
- `server/provider-usage.d.mts`

These implement the three fixes and their regressions. The corrections report is additional documentation. Existing UI, Chat authorization/persistence, SSE publication/client contracts, adapters, configurations, schemas, dependency manifests and index definitions have no additional changes in that comparison. The hash inventory establishes changed paths, not a complete archived textual diff; current implementation and relevant Git diffs were inspected directly. No broad architecture or naming audit was repeated.

## Finding resolution

All paths below are relative to `d21/`.

| Finding | Independent corrected outcome | Implementation / regression evidence | Status |
|---|---|---|---|
| SSE-01 — Medium / P2: cancellation between buffered frames | Original Engine assertion passes unchanged. Only `first` is emitted; attempt and checkpoint are `failed`, text empty, reason `Request cancelled.`, terminal event `cancelled`. Original standalone probe returns 409 and emits only `before stop`; the unconsumed terminal usage remains unknown. | `src/stream-frames.ts:37`, `:47`; `src/provider-stream.ts:33`, `:46`, `:65`, `:71`, `:84`; `src/engine.ts:142`, `:296`, `:342`. Tests: `src/provider-stream.test.ts:39`, `:68`; `src/experiment-persistence.test.ts:16`. | **VERIFIED RESOLVED** |
| SSE-02 — Medium / P2: partial cumulative receipt overwrite | Original probe preserves `cached_tokens: 80` alongside `cache_write_tokens: 0`. Normalized input/output remain 100/10. Synthetic cost is exactly **0.00016**, formerly 0.00024. | `server/provider-usage.mjs:20`, `:28`; `src/provider-stream.ts:54`, `:62`; `server/provider-usage.d.mts:2`. Tests: `src/provider-stream.test.ts:193`, `:211`; `src/experiment-persistence.test.ts:16`. | **VERIFIED RESOLVED** |
| SSE-03 — Low / P3: wrong-MIME body not disposed | Original open-body probe still returns 502 but now observes upstream cancellation. Non-2xx bodies remain available to their caller. Rejecting cleanup does not replace the protocol error. | `src/provider-stream.ts:20–23`; normal reader cleanup `src/stream-frames.ts:59–62`. Tests: `src/provider-stream.test.ts:164`, `:173`, `:181`. | **VERIFIED RESOLVED** |

### Cancellation, accounting and persistence boundaries

Cancellation is checked while iterating buffered lines, before tail processing, before each published text segment, after receipt callbacks and before terminal success. This also covers callbacks that abort on terminal usage. Tests exercise Responses SSE, Chat-compatible SSE and Ollama NDJSON, including final NDJSON without newline. Already accepted receipts survive unsuccessful completion; unseen receipts are not fabricated.

Engine classification is decided once before copying the result into the checkpoint. Cancelled attempts keep usage/cost but clear successful answer text and use the existing unsuccessful status; evaluator finalization applies the same rule. A Stop occurring after the result reaches the successful checkpoint does not retroactively change its status or terminal event. Existing checkpoint failures still propagate; the correction does not add retries or a separate persistence mechanism.

The recursive receipt merge uses the existing numeric/type/field/depth allowlist for each incoming update. Its sole production caller begins with an empty accumulator and subsequently passes only its own filtered receipts as prior state. It replaces reported values, including zero and false, preserves omitted values, and does not mutate earlier nested snapshots or add cumulative totals. Every collector invocation has its own accumulator. Tests cover nested cache/reasoning/OpenCode counters, explicit zeros, unknown fields on the next attempt, success, failure and cancellation. The helper is not a general arbitrary-object merge or a diagnostic publication mechanism.

The original Engine reproduction verifies in-memory state and the real persistence callback snapshot; it is not a claim of a live experiment-database write. Repository persistence regressions cover the existing writer/restore mechanisms with fixtures. Known receipt and cost assertions pass for both cancelled and completed checkpoints.

### Two-session HTTP isolation

Reran the original independent HTTP fixture unchanged. Both sessions reached provisional output with separate turn IDs. Cancelling B aborted B's upstream signal and saved zero B messages. A completed with two persisted messages, and A's history contained no B marker. Frame ownership assertions passed (12 observed A frames, 8 B frames). This uses real routes and disposable SQLite with mocked provider streams.

The historical owner-reported crossover remains unreproduced. Passing this bounded test is evidence of isolation for its schedule, not proof against every browser/multi-tab timing pattern.

## Mandatory Security Review

- **Disclosure and validation:** protected-output withholding, private memory preparation, RAG/citation validation and invariant regressions passed in the backend suite. No corrected file changes eligibility for provisional disclosure, memory authorization or final Chat commit checks. Credential fragment redaction and private reasoning/tool-call assembly tests passed.
- **Receipt safety:** the existing allowlist is unchanged. Strings, arbitrary diagnostic fields, non-finite/negative values and unsupported nesting do not enter the new merge through its actual caller. No generic merge of untrusted keys or new model-controlled authorization is introduced. Unknown usage/pricing is not replaced with invented zero values.
- **Authorization/isolation:** the independent overlapping-session fixture passed. Adjacent MCP session permissions and provider lifecycle regressions passed. Endpoint selection, credential access, Host/Origin guards and tool grants are unchanged by the corrections; frontend cancellation does not grant permissions.
- **Persistence:** no cancellation-based successful answer remains in the original Engine reproduction. Accepted-before-Stop results remain authoritative. Chat cancelled-response persistence and durable retry accounting tests passed; no new database schema or query construction was added.
- **Resources:** early MIME rejection initiates body cancellation without awaiting a potentially stalled cleanup; normal readers release their lock/listener in `finally`. EOF, reader error, explicit abort and rejecting cleanup cases passed. Actual remote teardown remains the transport's responsibility.
- **Injection and supply chain:** no new SQL, shell, file-path, HTML rendering, endpoint or deserialization execution surface is introduced. No dependency/lockfile change or installation was required. Existing limits and numeric filtering remain in force.

No new confirmed security vulnerability was found. This focused re-review did not repeat a full dependency-advisory scan, external SSRF/TLS test, browser XSS campaign, real credential validation or live MCP invocation. Multi-tenant RBAC/admin/password escalation is not an implemented account boundary in this local application. These limitations do not establish production-wide security. No real secret file or credential store was accessed.

## Independent commands and results

Commands ran from `d21/` unless stated otherwise. The original independent fixtures and console output remain with the local review evidence.

| Command | Independent result |
|---|---|
| `./node_modules/.bin/vitest run --config vitest.config.mjs` | **1 passed**. Original `engine-probe.test.ts` and assertion unchanged. |
| `node probes.mjs > probes.json` | Original diagnostic fixture unchanged; corrected observations captured. |
| `node assert-probes.mjs` | All three corrected outcomes asserted, including exact `0.00016`; separate from test counts. |
| `pnpm test src/provider-stream.test.ts src/experiment-persistence.test.ts src/conversational-rag.test.tsx src/chat-invariants.test.tsx src/session-actions.test.ts src/week2-agent-tool-lab.test.tsx src/provider-receipts.test.ts src/opencode-adapter.test.ts src/opencode-console-transport.test.ts src/openai-strict-validation.test.ts src/chat-run-log.test.tsx` | **118 passed**, 11 files. |
| `node --test --test-timeout=15000 server/execution-stream.node-test.mjs server/ollama-provider.node-test.mjs server/conversational-rag.node-test.mjs server/turn-usage.node-test.mjs server/invariants.node-test.mjs server/week4-execution.node-test.mjs` | **296 passed**, no failures/cancellations/skips. |
| `node --test --test-timeout=15000 server/provider-request-lifecycle.node-test.mjs server/session-mcp-integration.mjs server/scheduler-engine-integration.mjs` | **24 passed**, no failures/cancellations/skips. |
| `node --test --test-timeout=15000 isolation.node-test.mjs` | **1 passed**, original HTTP fixture unchanged. |
| `pnpm typecheck` | Exit 0. |
| `git diff --check`; `git diff --cached --check` (repository root) | Exit 0; nothing staged. |
| `./.codex/codegraph sync`; `./.codex/codegraph explore 'streamFrames collectProviderStream mergeProviderUsageReceipt cancelAttempt'`; `./.codex/codegraph status` | Exit 0; correct project index current, affected dependencies verified against source. |

**Independent total: 440 passed, 0 failed, 0 cancelled, 0 skipped** in completed focused runs. This matches the Developer's 440 count. Three diagnostic scenarios are additionally asserted, not counted as tests. Initial sandbox attempts were blocked by Vite-cache writes and loopback listener restrictions; authorized reruns succeeded. These environment failures are retained in separate logs, not concealed as passing product executions or counted twice.

The Developer's production-build and real-backend restart/data-fingerprint claims were not rerun or adopted as independent evidence. Production build/full regression QA were not requested for this focused re-review. Existing Node experimental/localStorage warnings did not fail tests. The source/tests and original reproduction assertions were not edited.

## Architecture, remaining limitations and QA readiness

The corrections extend the existing decoder, collector, filtered receipt module and Engine checkpoint boundary. No new provider stages, dispatch infrastructure, abstractions, schemas or dependencies were introduced. Buffered execution, provider-specific protocols, scheduling and MCP contracts retain their existing ownership; adjacent regressions passed. No architectural redesign is needed for these findings.

Accepted limitations carry forward: sequential current Ollama execution; memory preparation latency; no persistent provisional-event replay after reload; unknown native queue position. OpenAI owner manual acceptance remains separate from mocked evidence. Live OpenCode streaming and live MCP invocation remain unverified. Desktop/mobile layout, slow downstream/proxy behavior, component unmount, reconnect and browser multi-session timing still require final QA; actual upstream cleanup timing is transport-dependent.

Recommended final QA remains focused on A/B/A session switching and independent Stop, cancellation around receipt/commit boundaries, protected/RAG/tool output, buffered/streaming parity, usage after reload, and the approved responsive UI. Live paid-provider work requires its own authorization. **Ready for that QA phase; it has not been initiated here.**

## Evidence artifacts

Original fixtures and diagnostic captures remain with the local review evidence.

## Final Git status

Branch `d28`, HEAD `d8415d4606dc54267f830457371d926c3c173d39`. **44 modified tracked files, 0 tracked deletions, 62 expanded untracked files; nothing staged.** The untracked count includes this new report (61 before it). All 691 pre-existing files fingerprinted at re-review start remained unchanged. Only this report, disposable local review evidence and the requested CodeGraph derived index were written. No application source/test edits, user-data changes, configuration changes, restarts, staging, commits, pushes or merges were performed.
