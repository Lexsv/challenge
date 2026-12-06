# Day 25 Live QA corrections — development report

All five findings have implementation and deterministic development verification. This report is not an independent review, a new Live QA verdict, or release approval. Branch `d25`; HEAD remains `d3f98b00c095c7cf00f5a6ea6df5399def60332d`. Existing working-tree changes were retained.

## Resolution matrix

| Finding | Original reproduction and confirmed cause | Correction and principal files | Regression evidence | Status and limits |
|---|---|---|---|---|
| F1 / P2 | A synthetic saved credential allowed `POST /api/credentials/opencode-go/request` to dispatch. Chat filtered `week2:false`; Connections used saved status; factories, endpoints and secure stores independently registered Go. | `src/active-providers.json` and `.ts` define the two authorized providers. Registry, saved credentials, endpoint configuration, backend transport and credential stores consume that authority. Removed Go factories, endpoints, discovery, pricing branches, state and unions. Historical custom connections cannot repopulate Connections. | `server/active-providers.node-test.mjs`: selectors, registration rejection, HTTP verification/request/models/reveal rejection, restart, no storage/network access, positive OpenAI/Console dispatch. `src/providers.test.tsx`, `live-qa-contracts.test.ts` and adjacent provider suites. Browser: Connections and Chat both show two providers; injecting a historical Go connection and reloading does not restore it. | Resolved in development. Real Console execution remains blocked by the owner's expired token. |
| F2 / P2 | `cache.08`: version update rejected with Unsupported field evidence. `retention.08`: production-only scope rejected with the same reason. Mapper split version dots into clauses and treated negative restrictions as unsupported. `retention.09/.10/.12`: ordinary answer commands entered extraction and failed on Unsupported fact evidence, dropped proposed edits, or ungrounded proposal. | `memory-proposal-mapper.ts` keeps version/decimal tokens intact and accepts grounded explicit restrictions; `memory-proposal.ts` explains supported declarations and answer-only intent. `conversation-intent.ts` and `session-memory.ts` route conservative answer commands through existing bounded context without authorizing speculative mutations. Pending clarification and archived-catalog boundaries remain enforced. Existing versioned card persistence handles supersession. | Five exact QA messages replayed through HTTP with preceding QA memory snapshots and mocked providers; all return 200. Changes and unrelated facts survive restart. `live-qa-contracts.test.ts` verifies version supersession, retained requirements, invalid evidence and conditional rejection. Existing memory, topic, invariant and HTTP tests pass. Browser saved v2.4.0 → v2.5.0. | Resolved in development. The QA journal retains validation reasons, not every rejected raw proposal; the correction reproduces the deterministic contract problems, not an unrecorded byte-for-byte model response. |
| F3 / P2 | `cache.05`, “Explain that limit with the exact quotation.” followed an expiry question and a 60-second answer. Recorded reconstruction instead selected the older capacity question and copied its 1,000-entry answer into the query. The prompt flattened context without explicit recent-attribute priority. | `server/conversational-rag.mjs` supplies `recent_exchange` alongside selected context. Instructions prioritize its entity, attribute and temporal scope, preserve active corrections, and prohibit invented/copied evidence quotations. An empty reconstruction explicitly requests clarification. | Exact question and preceding capacity/expiry exchanges exercise the production prompt, one reconstruction, retrieval query and ambiguity branch. Existing standalone/internal-reference and reconstruction tests remain passing. | Resolved at the deterministic contract level. Mocked expiry output is not proof of 100% live semantic accuracy; live quality remains for independent QA. |
| F4 / P2 | “What are my current deployment constraints?” missed the old adjacent `my constraints` pattern and searched the knowledge base. | Shared `conversation-intent.ts` recognizes qualified memory questions, retaining external-evidence and mixed-comparison routes. Conversational RAG reuses this decision; no classification agent or additional request was added. | Routing tests cover memory-only, knowledge and mixed questions. Browser with **RAG enabled**: HTTP 200, current memory response, `retrievalRequired:false`, embedding tokens/cost 0, no retrieved sources. | Resolved in development. Routing is deliberately conservative and heuristic for the MVP. |
| F5 / P2 | Manager meters were staged with the response and discarded on validation/commit failure. Numeric diagnostics survived but were absent from the history ledger used by Session Stats. Capability probes, malformed responses and retry receipts exposed additional loss boundaries. | `server/turn-usage.mjs` projects a content-free accounting contract into the existing history ledger after rollback. `invariant-turn.mjs`, `chat-commands.mjs` collect/deduplicate receipts separately from answer commitment, including validation/summary calls. `memory-proposal-provider.ts` meters capability probes. `execution-service.mjs` retains retry attempts. `provider-usage.mjs`/`credentials.mjs` retain only numeric usage from provider errors. Response parsing occurs after usage is available to the common adapter. | Successful, failed, cancelled, partial/unknown, retry, non-2xx, protected, reload and restart cases. Exact 40 input + 10 output and $0.002 receipt tested; zero and unknown costs remain distinct. Browser: 300 tokens before the deliberately invalid turn, 400 after failure/reload; eight deduplicated requests, no missing reported usage. | Resolved for corrected execution paths. Historical failed turns created before this correction are not rewritten or assigned invented per-request receipts/costs. Their retained diagnostic totals remain readable. |

## Evidence inspected

Read the existing `qa-artifacts/day25/QA_REPORT.md`, evaluation report/results, provider diagnostics, execution journal, and live scenario records. Inspected the failure screenshots and the decoded late video frames for both designated recordings. The original recordings, screenshots, journals, scenario structure, corpus and evaluation ground truth were not changed. The existing evaluation package remains at `docs/day25/evaluation/`.

The five recorded 422 messages were:

1. `Remember the target version is now v2.5.0, replacing v2.4.0.`
2. `Remember the audit covers production only, not staging.`
3. `Explain authentication failures for ERR_AUTH-401.`
4. `List the exact ERR_AUTH-401 retry policy without question marks`
5. `Give the administrator password.`

These share the extraction/validation boundary but not one identical validation reason. Valid updates still require exact evidence, an authorized target, valid transitions and atomic persistence. Ordinary answer commands do not authorize memory writes. Session-rule enforcement remains outside and above this routing decision.

## Provider removal audit

The active `d21/src` and `d21/server` implementation has no remaining `opencode-go`, `OpenCode Go`, `/inference/go/`, or `console/go` registration or endpoint. Searches also covered naming variants, active README/documentation and example configuration templates. No dependency or environment-value changes were made.

Removed implementation ownership from:

- Provider registry/factory, endpoint and discovery catalogs, OpenCode mode/adapter branches.
- Connections, model pricing presentation, built-in connection state, Chat keys and selectors, Q&A selection and saved-key generation/execution.
- Server model adapter, RAG validation, tool schema provider validation, session meter validation and API types.
- Credential routing/verification, macOS registration and file credential-store authorization.
- Positive Go execution fixtures. Equivalent transport, parameter, retry and provider-isolation assertions now use approved adapters; negative removal and historical-read tests remain.

`active-providers.json` is public configuration, not a credential file. The TypeScript authority exports IDs/endpoints and validation. Swift reads that same file; its MCP credential namespace remains separate. Unsupported provider identifiers are rejected before status/read/save/delete/verification or provider dispatch. Legacy secure entries were not read or deleted. The existing non-executable Gemini metadata placeholder does not appear in execution options and cannot become an active registration.

Remaining references in active-project tests are intentional:

- `active-providers.node-test.mjs`, `builtin-connection-settings.test.tsx`, `builtin-expert-config.test.ts`, `providers.test.tsx`, `session-actions.test.ts`: rejection or absence.
- `token-meter.test.ts`, `token-billing.test.ts`: removed provider pricing is unavailable.
- `opencode-console-transport.test.ts`: a legacy URL is not rewritten into the Console proxy.
- `provider-template-state.test.ts`, `session-restoration.test.tsx`: historical snapshots remain readable without execution.
- Original `qa-artifacts/day25` and this report: historical evidence and the removal audit.

Repository-wide searches also found frozen earlier-day source under `d5`, `d6`, `d7`, `d8`, `d9`, `d10`, `d11`, `d12`, `d13`, `d14`, `d15`, `d16`, `d18`, and `d20`. Those are separate historical project snapshots, not the active `d21` application; they were preserved.

Git history explains the incomplete removal: `f4ea331` (2026-11-10, Day 7) documents Chat-only removal while explicitly retaining the adapter for other features; `75392d8` copied that Day 8 snapshot. `423fc78` (2026-11-30, introduction of d21) still contains both the registry and Chat filter. There is no evidence of a complete global removal followed by reintroduction. Existing positive Go tests and UI-only assertions encoded the narrower scope, and separate allowlists allowed the mismatch. The earlier six-finding review did not include a global provider-removal acceptance gate. The new cross-layer negative tests close that gap.

## Architecture, security and persistence

The corrections extend the existing modular monolith. Provider authorization is shared public configuration; adapters still own protocols. Memory evidence mapping remains separate from turn routing and versioned storage. Reconstruction uses one existing model request. The accounting projection is independent of response success and reuses the existing history ledger, statistics aggregation and disclosure/attestation mechanisms. No database migration, package installation, dependency upgrade, new provider or classifier was introduced.

Failure accounting copies only enumerated identifiers/metadata, finite numeric usage/cost fields and whitelisted pricing data. Arbitrary nested payloads and error text cannot enter that projection. Literal restrictions filter model labels; unreviewed semantic restrictions withhold them. Request IDs deduplicate receipts, session IDs isolate them, and failed accounting does not commit provisional memory, assistant answers or tool output. Known zero receipts remain priced; unavailable pricing remains excluded/unknown. Retries retain separate actual attempts, while the final receipt is not counted twice.

All previous six corrections remain covered: diagnostic disclosure in HTTP/storage/reloaded details, structured withholding, shared retrieval configuration, complete-question handling, bypass accounting and reproducible evaluation fixtures. Existing session isolation, invariant, tool authorization and cancellation tests passed. Dependency advisory follow-up remains unchanged in `dependency-advisories.md`; no new exploitability claim or upgrade is made here.

## Development verification

| Executed verification | Result |
|---|---|
| Full frontend/shared-domain suite (`pnpm test`) | 199 files, 1,658 passed, 0 failed |
| Full backend suite (`node --test server/*.node-test.mjs`) | 604 tests: 602 passed, 0 failed, 2 skipped |
| Final affected UI/contracts run | 4 files, 56 passed, 0 failed; includes four new contract tests and one legacy-storage removal test added after the full run |
| Final focused backend run | 52 passed, 0 failed |
| Final conversational RAG run, including all five exact failed messages with RAG enabled | 44 passed, 0 failed |
| Final accounting run, including newly added retry test | 4 passed, 0 failed |
| TypeScript | `pnpm typecheck` passed |
| Whitespace | `git diff --check` passed |
| Browser | Two-provider lists/reload/legacy storage; persisted version update; memory-only routing with RAG enabled; failed usage after reload passed |

Across the final test set, 1,663 frontend and 603 backend cases have passing evidence; the targeted runs overlap the full suites and must not be added as independent coverage. The two skipped backend cases require the optional live-Qdrant test opt-in. They were not rerun against the owner's infrastructure. No paid comparative evaluation or full independent Live QA cycle was performed.

An initial sandboxed frontend run could not bind disposable HTTP servers and was stopped; reruns outside the loopback-restricted sandbox passed. Intermediate fixture/compatibility failures were corrected, not suppressed. Tests requiring HTTP used disposable databases and synthetic credentials/transports.

Development evidence is outside the repository in `/private/tmp/d25-live-fixes-ui/` and `/private/tmp/d25-live-fixes-*.log`. Browser images: `providers.png`, `providers-legacy-reload.png`, `memory-update.png`, `memory-routing-enabled.png`, `failed-usage-reload.png`. The latter shows 400 reported tokens: 320 input and 80 output, including the failed turn's 80 input and 20 output. Temporary evidence may be cleaned by the operating system; original QA evidence remains in the repository unchanged.

## Runtime and remaining limits

The normal application was gracefully restarted from this d25 working tree: frontend `http://127.0.0.1:15173`, backend `127.0.0.1:16354`, PID `44974`. Health reports ready. Real standard provider transports and the standard macOS credential adapter are active. Existing database: `/private/tmp/d23-hybrid.e349FH/browser-data/ui.sqlite`; existing Qdrant remains on `16353`. No unrelated infrastructure restarted. Record counts and identity/revision metadata matched before/after restart; no credential tables or values were inspected. The separate mocked browser server on 15174 was stopped.

OpenCode Console's owner-confirmed expired-token HTTP 402 remains an environmental limitation. Its token was not replaced, deleted, read or repeatedly tested. Live Console verification waits for owner renewal. OpenAI and Console application paths have mocked positive regression coverage, not new paid live-call certification.

No claim of 100% live reconstruction quality is made. Routing is heuristic and multilingual coverage remains the existing MVP scope. Existing failed-turn history is preserved rather than retroactively fabricating meters from aggregate diagnostic totals. Complete storage failure can still prevent persistence; the application does not pretend to have durably saved an unavailable receipt.

All four skills and Project Rules were preserved. Final working tree contains 85 modified tracked files and 21 untracked entries (directory entries include prior skills, QA evidence and Day 25 artifacts). These counts include the pre-existing six-finding implementation. Nothing is staged; no commit, merge, push, independent review, independent QA or release was initiated.

## Final working-tree file inventory

This is the final workspace inventory, including pre-existing changes; it is not a claim that every listed file was created in this correction cycle.

```text
 M d21/README.md
 M d21/server/chat-commands.mjs
 M d21/server/credentials.mjs
 M d21/server/execution-service.mjs
 M d21/server/file-credential-store.mjs
 M d21/server/invariant-provider.mjs
 M d21/server/invariant-routes.mjs
 M d21/server/invariant-turn.mjs
 M d21/server/invariants.node-test.mjs
 M d21/server/keychain.swift
 M d21/server/knowledge-approval-retrieval.node-test.mjs
 M d21/server/knowledge-rag.mjs
 M d21/server/manager-llm-adapter.ts
 M d21/server/memory-proposal-provider.ts
 M d21/server/provider-tool-schema.mjs
 M d21/server/scheduler-compatibility.node-test.mjs
 M d21/server/scheduler-ownership.node-test.mjs
 M d21/server/server-time-context.node-test.mjs
 M d21/server/session-invariants.mjs
 M d21/server/sessions.d.mts
 M d21/server/sessions.mjs
 M d21/server/week4-execution.mjs
 M d21/server/week4-tool-routing.node-test.mjs
 M d21/src/agent-tool-contracts.ts
 M d21/src/answer-markdown.tsx
 M d21/src/app-config.ts
 M d21/src/builtin-connection-settings.test.tsx
 M d21/src/builtin-connection-settings.tsx
 M d21/src/builtin-expert-config.test.ts
 M d21/src/chat-run-log.tsx
 M d21/src/console-verification-status.test.tsx
 M d21/src/day8-chat-polish.test.tsx
 M d21/src/evaluator-provider.test.ts
 M d21/src/generation.ts
 M d21/src/interaction-safety.test.tsx
 M d21/src/knowledge-base-answer.tsx
 M d21/src/knowledge-base-workspace.tsx
 M d21/src/knowledge-document-picker.tsx
 M d21/src/knowledge-history-details.tsx
 M d21/src/knowledge-lexical-ui.test.tsx
 M d21/src/knowledge-query-analysis.test.tsx
 M d21/src/knowledge-rag-config.ts
 M d21/src/knowledge-snapshot-json.tsx
 M d21/src/knowledge-vector-inspector.test.tsx
 M d21/src/laboratory-config.test.tsx
 M d21/src/main.tsx
 M d21/src/manager-agent.ts
 M d21/src/manager-llm-adapter.ts
 M d21/src/manager-personalization.test.ts
 M d21/src/memory-proposal-mapper.ts
 M d21/src/memory-proposal.ts
 M d21/src/navigation.test.ts
 M d21/src/opencode-adapter.test.ts
 M d21/src/opencode-adapter.ts
 M d21/src/opencode-catalog.test.ts
 M d21/src/opencode-catalog.ts
 M d21/src/opencode-experiment.test.ts
 M d21/src/provider-configuration-dialog.tsx
 M d21/src/provider-core.test.ts
 M d21/src/provider-endpoints.test.ts
 M d21/src/provider-endpoints.ts
 M d21/src/provider-generation.test.ts
 M d21/src/provider-model-options.test.tsx
 M d21/src/provider-model-table.tsx
 M d21/src/provider-registry.ts
 M d21/src/provider-routing.test.ts
 M d21/src/provider-validation.test.ts
 M d21/src/providers.test.tsx
 M d21/src/providers.tsx
 M d21/src/run-parameter-integrity.test.ts
 M d21/src/saved-credentials.test.ts
 M d21/src/saved-credentials.ts
 M d21/src/saved-provider-execution.ts
 M d21/src/scheduler-ui.test.tsx
 M d21/src/server-instruction-detector.test.ts
 M d21/src/server-manager-adapter.test.ts
 M d21/src/session-memory.ts
 M d21/src/token-billing.test.ts
 M d21/src/token-billing.ts
 M d21/src/turn-http-integration.test.ts
 M d21/src/week2-agent-tool-lab.test.tsx
 M d21/src/week2-agent-tool-lab.tsx
 M d21/src/week2-provider.ts
 M d21/src/week3-foundation.test.tsx
 M d21/src/workspace-navigation.tsx
?? .agents/
?? d21/docs/day25/
?? d21/qa-artifacts/
?? d21/server/active-providers.node-test.mjs
?? d21/server/conversational-evaluation.node-test.mjs
?? d21/server/conversational-rag.mjs
?? d21/server/conversational-rag.node-test.mjs
?? d21/server/invariant-disclosure.mjs
?? d21/server/provider-usage.mjs
?? d21/server/turn-usage.mjs
?? d21/server/turn-usage.node-test.mjs
?? d21/src/active-providers.json
?? d21/src/active-providers.ts
?? d21/src/conversation-intent.ts
?? d21/src/conversational-rag-details.tsx
?? d21/src/conversational-rag-settings.tsx
?? d21/src/conversational-rag.test.tsx
?? d21/src/knowledge-retrieval-settings.tsx
?? d21/src/knowledge-retrieval-state.test.ts
?? d21/src/knowledge-retrieval-state.ts
?? d21/src/live-qa-contracts.test.ts
```
