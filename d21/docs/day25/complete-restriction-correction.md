# Day 25 — complete restriction validation (R1)

R1 has a deterministic development correction within the existing scalar-memory contract. This report is development evidence, not independent acceptance, Live QA or release approval. The Developer skill was loaded. R2/R3 implementations remain unchanged.

## Root cause and invariant

The latest review brief, previous correction reports, and `/private/tmp/d25-final-r1-independent.mjs` were inspected before editing. The unchanged fixture reproduced the remaining defect: 24 cases passed and the cross-clause acceptance case failed because the application returned HTTP 200, saved `production and preview`, and retained it after restart despite `exclude preview`.

The prior cycles addressed successively wider portions of **selected evidence**: the trailing value, the declaration head, then the whole selected clause. None proved that omitted parts of the original instruction were irrelevant. Thus evidence selection still let untrusted extraction determine which restrictions validation could see.

The new invariant at the existing mapper boundary is: **a scope mutation cannot use one clause as its authority unless every other clause in the original instruction is demonstrably independent of that target/field.** Evidence matching remains necessary, but cannot authorize ignoring related or ambiguous declarations. No new restriction keyword list is used to detect omitted qualifiers: every omitted clause is checked, regardless of its wording, position or polarity.

## Validation flow and supported boundary

1. Existing code resolves the target and locates its evidence in the original instruction, preserving ambiguity checks and exact offsets.
2. Existing clause boundaries are retained for provenance. For scope edits, the new `completeRestrictionContext` check examines the **entire original instruction**, including clauses preceding the cited evidence.
3. In a multi-clause instruction, the selected declaration must also be the grounded target declaration. The model cannot choose a neighbouring entity's evidence instead.
4. Omitted clauses are allowed only when a bounded, explicit declaration establishes a distinct named subject with no reference back to this target, or an unambiguous different field. Existing field aliases and stored field names supply those contracts. Simple commands about another field (for example, leaving the version unchanged) are allowed. Dependent prose, pronouns, overlapping identities, corrections, or a possible second command do not establish independence.
5. If any clause may modify the same restriction, the mapper rejects through the existing unsupported-evidence error. It does not merge clauses, subtract set members, infer a corrected scope, or ask an additional model.
6. A complete supported single-clause declaration then passes the existing whole-value, polarity, uncertainty and state-transition checks. Existing persistence applies only after successful validation.

**Related multi-clause restrictions are deliberately unsupported as scalar updates**, including proposals quoting the entire compound instruction or a seemingly correct simplified value. They fail closed and preserve prior memory. For example, `production and staging. Correction: production only` requires a clear single-declaration update; the mapper does not infer that replacement. The existing single-declaration form `scope is production only, replacing staging` and version supersession remain supported.

Clearly unrelated examples—`The deployment process excludes staging` and `A separate report excludes preview`—do not change or invalidate the audit scope. Independence recognition is intentionally narrow: explicit English subjects/field declarations and simple separate values or commands. More complex or multilingual cross-clause relationships may require a clearer instruction. Existing single-clause language support is retained. This is not a general-purpose parser or a claim of universal linguistic correctness.

## Original reproductions

| Contradictory scope proposal | Before this cycle | Final development result |
|---|---|---|
| `covers production only, not staging` → `staging` | 422, no mutation | 422, no mutation; complete legitimate restriction still succeeds |
| `never covers staging` → `staging` | 422, no mutation | 422, no mutation; complete legitimate negative statement still succeeds |
| `never covers staging or development` → excluded list | 422, no mutation | 422, no mutation; complete legitimate negative statement still succeeds |
| `scope is production and preview; exclude preview` → affirmative list | **200, incorrect scope persisted** | **422, previous scope/facts unchanged after reload/restart** |

The complete compound version of the fourth instruction is also rejected because its scalar interpretation is unsupported. Its single-clause equivalent remains supported. No previous evidence or frozen expectation was edited.

## Regression evidence

Added 60 mapper tests and 25 full HTTP tests. Coverage includes all requested cross-clause examples, explicit exceptions, multiple allowed/excluded values, corrections, unrelated entities/fields, unsupported full compound evidence, neighbouring-target evidence, and preservation of prior state. The HTTP cases seed the original retention scenario's memory in disposable databases and verify unchanged unrelated fields/facts, reload and backend restart.

A bounded 32-case metamorphic matrix varies excluded lists, semicolon/period/exclamation/newline boundaries, qualifier position and capitalization. For each case, the original unrestricted candidate is accepted, adding the restriction rejects it, and shortening or broadening its evidence does not authorize it. Separate tests cover same-clause conjunction/prohibition and explicit legitimate replacements. No existing assertions were weakened.

All five frozen valid QA messages still succeed under controlled mocked conditions: version replacement, production-only scope, authentication explanation, retry-policy listing, and password request. Version/scope updates persist, unrelated facts remain, and answer-only routing remains read-only. R2 retrieval routing, R3 retry totals, failed/cancelled/partial accounting and restart consistency pass unchanged.

| Executed run | Passed | Failed | Skipped / blocked |
|---|---:|---:|---:|
| Before-edit independent fixture | 24 | 1 expected defect reproduction | 0 / 0 |
| Initial new mapper run | 121 | 2 fixture ambiguity errors | 0 / 0 |
| First broader frontend/domain run | 302 | 0 | 0 / 0 |
| First broader backend/security run | 210 | 0 | 0 / 0 |
| Final frontend/domain run (14 files) | **304** | **0** | **0 / 0** |
| Final backend/security/evaluation run | **210** | **0** | **0 / 0** |
| Unchanged latest independent fixture, rerun as development regression | **25** | **0** | **0 / 0** |

The initial mapper test failures correctly rejected repeated, ambiguous `audit` target quotes; the new tests were corrected to cite the unique `The audit covers` declaration. Existing evidence-ambiguity checks were preserved. The final additional guard rejects a second command hidden inside a supposedly unrelated declaration. Reruns overlap; the final frontend/backend verification set contains **514 cases**, not the sum of all executions.

The final TypeScript check initially found an inferred `never[]` union in the word-list helper; an explicit `string[]` return annotation fixed it without changing runtime behavior. TypeScript and `git diff --check` then passed, and all 125 mapper/contracts tests passed again. Offline evaluation output equals the existing frozen `offline-results.json`; corpus, mappings and scoring are unchanged. This establishes fixture reproducibility, not live semantic model quality.

Security coverage includes protected success/failure/cancellation diagnostics, structured withholding, safe persisted errors, session isolation, deterministic tool authorization, stale/revoked access, unsupported-provider rejection and the two-provider registry. No provider architecture, pricing, credentials, dependencies, database schema, accounting or reconstruction implementation changed. No paid request was executed. OpenCode Console's expired-token limitation remains unchanged.

## Exact files and source evidence

- `src/memory-proposal-mapper.ts`: the only implementation edit; adds the instruction-level completeness check before scalar restriction acceptance.
- `src/live-qa-contracts.test.ts`: mapper, independence and metamorphic coverage; helper accepts a unique target quote for repeated-subject fixtures.
- `server/conversational-rag.node-test.mjs`: appended R1 cross-clause HTTP/restart cases; existing R2/R3 tests and their implementations preserved.
- `docs/day25/complete-restriction-correction.md`: this new report.

Pre-correction complete copies, tracked diffs, SHA-256 inventory, post-correction source copies and logs are in `/private/tmp/d25-complete-r1/`. Baseline files are `memory-proposal-mapper.ts`, `live-qa-contracts.test.ts`, and `conversational-rag.node-test.mjs`; corrected copies have `after-` prefixes. Original independent fixtures and QA evidence remain untouched. Temporary evidence may be cleaned by the operating system.

| Identical Git counting convention | Before | After |
|---|---:|---:|
| Modified tracked files | 85 | 85 |
| Collapsed untracked entries | 21 | 21 |
| Expanded untracked files | 161 | 162 |
| Staged paths | 0 | 0 |

Branch remains `d25`, HEAD `d3f98b00c095c7cf00f5a6ea6df5399def60332d`. The three edited source/test files were already modified or untracked. Only this report is new. Hash checks preserve the four skills, prior QA evidence, frozen evaluation material and R2/R3 implementations. No deletion, staging, commit, merge, push, independent review, Live QA or release was performed.

## Runtime handoff

After verification, only the Day 25 frontend/backend process was restarted (final PID **76150**) from the corrected working tree. **http://127.0.0.1:15173** reports ready in application mode; backend listens on 16354. Normal real-provider transports and credential storage are active. No mocked verification server remains on 15174/16356, and no live provider verification/completion request was made.

Existing SQLite state at `/private/tmp/d23-hybrid.e349FH/browser-data/ui.sqlite` and document/index state were preserved. Record counts and identity/revision metadata matched before/after restart; credential/secret tables were excluded from inspection. Qdrant and unrelated infrastructure were not restarted. Runtime evidence is `/private/tmp/d25-complete-r1/restart-preservation.json`.

Live semantic reconstruction quality remains unverified and outside this correction. Development work stops here.
