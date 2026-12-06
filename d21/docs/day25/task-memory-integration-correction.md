# Day 25 — Task Memory Integration Correction

Development verification completed on branch `d25`, baseline `d3f98b00c095c7cf00f5a6ea6df5399def60332d`. This is implementation evidence, not independent acceptance or live model-quality evaluation.

## Corrections and reproduction evidence

The Developer skill was loaded. Inputs included `qa-artifacts/day25-live-retest/QA_REPORT.md`, frozen English/Russian scenarios, and `/private/tmp/d25-memory-investigation/investigation.test.mjs` and `probes.mjs`. Before modification, all 14 diagnostic probes reproduced their expected findings; these were defect-confirmation probes, not passing product acceptance tests.

| Defect | Confirmed cause | Correction and controlled result |
|---|---|---|
| Read requests enter mutation extraction | English imperative-only read guard; Russian recall vocabulary missing | Shared EN/RU intent helpers recognize questions and answer commands, distinguish command-position mutations from verbs inside questions, and preserve mixed knowledge routing. Frozen Russian recall/token questions complete without unintended writes. Recognized recall bypasses extraction. |
| Pending clarification hijacks independent turns | Pending catalog state overrides a new update or answer request | Recognized independent requests expire pending state provisionally. Short target-selection replies retain the original clarification path and provenance. Both pending-read and pending-write states accept independent updates/reads; restart preserves the result. |
| Legitimate goal/restriction proposals fail | Russian field aliases and colon-prefixed directives disagree with mapper ownership/polarity rules; labelled restriction headings discard the preceding goal's owner; prompts disagree on scalar restrictions versus notes | Align aliases, heading ownership, and extraction instructions. A bounded new-goal-plus-labelled-scope form is accepted only when the entire goal is retained and the complete scope passes polarity validation. Frozen Russian initialization and scope replacement now complete. Existing cross-clause R1 rejection remains intact. |
| Repair is blind and rejects legitimate restoration | Retry receives neither rejected proposal nor specific reason; claim equality forbids restoring omitted restriction text | Existing single repair receives proposal and reason. Same-target, same-field scalar restriction expansion is permitted; all edits are remapped against the original instruction. Target/field changes, dropped edits, invented values, and unsupported qualifiers remain rejected. The `staging` proposal can become the complete `production only, not staging` restriction, never an affirmative excluded value. |
| Missing replay evidence | Only final failure category survives | Capture original source, extraction context, parsed proposal, attempt number, and validation reason. Reuse disclosure filtering before diagnostic publication/persistence. Successful validation evidence is stored on the existing run event; failed evidence uses existing execution errors. Protected payloads are redacted or omitted. No raw provider error payload is added. |

Six deterministic HTTP 422 diagnostic cases concerned Russian initialization (two), colon-prefixed negative restrictions, pending-read/version update, Russian recall, and the Russian token question. The corresponding mapper/HTTP regressions now accept supported proposals or bypass extraction. The stale clarification answer and blind-repair reproductions are also covered. All five original valid Live QA HTTP scenarios pass unchanged.

## Execution and contracts

The existing recent-dialogue, summary, and durable memory architecture is preserved. Recognized reads use bounded dialogue and authoritative task records; original-message recall reuses the existing evidence lookup. Reads are marked processed so consolidation does not later reinterpret them as mutations. Independent requests clear pending state in the provisional snapshot; rejected turns retain committed memory.

Writes continue through the existing extraction schema, target resolution, deterministic mapper, topic transition validation, provisional memory, final invariant validation, and transactional commitment. Clarification replies use the original pending instruction plus current target evidence. No stage, provider, classifier, dependency, database migration, or additional model-call allowance was introduced. Repair remains bounded to the existing two total attempts.

Restriction restoration is deliberately narrow: the target, field, edit kind/count and provenance must remain equivalent; only a scalar scope/requirement may expand to complete source wording, and the mapper must independently accept it. Unsupported compound restrictions still fail closed. This is bounded EN/RU language support, not universal linguistic interpretation. Historical field lookups retain their existing evidence-selection path. Invalid JSON diagnostics record its category rather than retaining arbitrary raw provider text; protected/withheld evidence cannot provide a complete offline replay.

## Verification

| Executed check | Passed | Failed | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Memory/domain/frontend regressions, 15 files | 330 | 0 | 0 | 0 |
| Backend/security/offline evaluation regressions, 8 files | 221 | 0 | 0 | 0 |
| Final targeted rerun after replay-diagnostic additions (overlaps above) | 35 | 0 | 0 | 0 |

Unique suite total: **551 passed, 0 failed, 0 skipped, 0 blocked**. The final targeted rerun comprises 24 domain tests and 11 HTTP integration tests; it is not added to the unique total.

- Four frozen 12-message conversations replayed from empty sessions: **48/48 HTTP 200**, with controlled extraction/answer providers and RAG disabled to isolate memory integration. Asserted initialization, task-state stability on answer-only turns, updates, unrelated restrictions, recall context, and reload/restart persistence. This does not score generated answer semantics.
- Empty-session clarification lifecycle persists pending state across restart and commits the selected target with original instruction and `resolvedBy` evidence.
- R1 polarity/exclusion/cross-clause protections, all five original valid updates/answer requests, R2 full-flow mixed retrieval, R3 retry totals, failed/cancelled/partial accounting, structured withholding, protected diagnostic history, session isolation, tool authorization, and removed-provider rejection pass.
- Protected repair test correctly returns **409**, keeps committed memory, and filters source/context/proposals in HTTP and persisted errors after restart.
- Offline corpus/chunk/evidence reproducibility checks pass; six frozen English source/manifest checksums match the prior QA manifest. Frozen scenarios and scoring assets were not edited.
- `pnpm typecheck` and `git diff --check` pass.
- Initial sandbox-denied loopback tests were rerun with authorized disposable listeners. Intermediate recall regressions were corrected by reusing original-evidence lookup; existing assertions were not weakened. A new test's mock type and provenance expectation were corrected to the existing contracts.

Commands and outputs: `/private/tmp/d25-memory-integration/{before.tap,frontend-authorized.log,backend.log,unit-final.log,diagnostics-final.tap,typecheck-final.log}`. Baseline source copies, SHA-256 hashes, inventory, and the task-only patch are in that directory (`hashes-before.json`, `hashes-after.json`, `git-before.txt`, `git-after.txt`, `cycle.patch`).

## Exact change scope

| File | Direct purpose |
|---|---|
| `src/conversation-intent.ts` | Shared EN/RU read/mutation and memory-only recognition |
| `src/session-memory.ts` | Clarification lifecycle, read evidence, bounded repair feedback and diagnostic observer |
| `src/memory-proposal-mapper.ts` | Field/heading ownership, colon-aware polarity, bounded goal initializer and restriction-repair equivalence |
| `src/memory-proposal.ts` | Align extraction instructions with supported deterministic contracts |
| `server/invariant-turn.mjs` | Filter and retain replay diagnostics through existing persistence boundaries |
| `server/conversational-rag.node-test.mjs` | Reuse disposable HTTP fixture for 11 new memory integration tests |
| `src/task-memory-integration.test.ts` (new) | 24 focused intent, ownership, polarity, repair and clarification regressions |
| `docs/day25/task-memory-integration-correction.md` (new) | This development report |

R2/R3 orchestration/accounting implementations, provider architecture, skills, Project Rules, historical QA evidence, and evaluation ground truth were not changed. Existing working-tree changes were preserved. Inventory using porcelain status: before **85 modified tracked / 21 collapsed untracked / 189 expanded untracked / 0 staged**; after **85 / 22 / 191 / 0**. No commits, merges, pushes or release actions.

## Runtime and limitations

Only the Day 25 application process was restarted: PID 76150 → 85598. Frontend `http://127.0.0.1:15173` and backend port 16354 are ready, using normal real-provider transports and the existing persistent database. Non-secret identity/revision/count fingerprints matched across restart. No mock verification listener remains active; unrelated infrastructure was not restarted. Evidence: `/private/tmp/d25-memory-integration/restart-preservation.json`.

No paid provider requests were executed. OpenCode Console live verification remains blocked by the owner-confirmed expired token; credentials were untouched. Actual live extraction and semantic reconstruction quality remain unverified. Independent Code Review and Live QA were not initiated.
