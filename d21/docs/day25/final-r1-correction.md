# Day 25 — final R1 development correction

R1 is corrected and development-verified. R2/R3 implementation files are unchanged. This is not independent acceptance, Live QA, or release approval.

## Cause and correction

`restrictionValue()` previously retained only the text after a field/verb. It could therefore discard governing negation in “never covers” and mistake the excluded object for an affirmative scope.

The mapper now validates both the retained value and the omitted declaration head. A shared polarity check applies to the head, operator and complete restriction. If negation/exclusion governs the field or verb, abbreviated object evidence is unsupported; a valid proposal must retain the complete statement. Trailing exclusions remain part of the value. Scope edits require the complete supported value even for affirmative declarations, preventing `production only` from silently becoming `production`. The proposed value must match its evidence, so quoting the full negative sentence cannot justify an affirmative suffix.

Complete statements may omit only the `Remember` directive. Existing field aliases now recognize `cover` and `exclude` forms, with exclusion operators subject to the same polarity boundary. Conditional/uncertain scope proposals fail closed. Existing target resolution, evidence location, transition validation, rollback and persistence are reused. No prompt changes, new model requests, parser, dependency, API or schema change was introduced.

## Before and after

The supplied `/private/tmp/d25-r123-independent.mjs` was read and executed before edits. A separate copy changed only its scenario/value to reproduce the multiple-exclusion case; original evidence was not modified.

| Contradictory proposal | Before | After |
|---|---|---|
| “never covers staging” → `staging` | HTTP 200, incorrect scope persisted after restart | HTTP 422, original memory unchanged after reload/restart |
| “never covers staging or development” → `staging or development` | HTTP 200, incorrect scope persisted after restart | HTTP 422, original memory unchanged after reload/restart |
| “covers production only, not staging” → `staging` | HTTP 422 | HTTP 422; previous correction preserved |

## Parameterized coverage

All eleven requested restriction forms have positive and contradictory HTTP cases, each checking reload/restart persistence. Valid negative declarations preserve their complete statement; valid affirmative/trailing-exclusion declarations preserve the complete value. Contradictory and incomplete values are rejected, with unrelated facts and fields unchanged.

The mapper suite additionally checks negation governing the field, contractions, negation of the entire statement, contradictory values quoting otherwise complete evidence, unrelated negation in a separate clause, and unsupported conditional/uncertain proposals. Existing version supersession and all five original valid HTTP 422 scenarios still pass.

Added **48 mapper cases and 22 HTTP cases**. No existing assertions were weakened.

## Exact changed files

| File | Direct relationship to R1 |
|---|---|
| `src/memory-proposal-mapper.ts` | Only implementation change: polarity-preserving restriction validation |
| `src/live-qa-contracts.test.ts` | Parameterized positive/negative mapper and ambiguity coverage |
| `server/conversational-rag.node-test.mjs` | Appended R1 HTTP/persistence matrix; existing R2/R3 tests unchanged |
| `docs/day25/final-r1-correction.md` | New development report |

Baseline source copies, tracked diffs, inventories and SHA-256 hashes were captured before implementation under `/private/tmp/d25-final-r1/`. The after-change hash audit found only the three listed implementation/test files changed; the report is the sole new file. R2/R3 implementations, provider authority, four skills, Project Rules, previous QA evidence and frozen evaluation material are preserved.

## Executed verification

| Run | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Before-edit independent R1 probes | 1 | 2 expected defect reproductions | 0 |
| Initial mapper/adjacent run | 116 | 2 | 0 |
| Final frontend/domain run, 14 files | **244** | **0** | **0** |
| Backend/security/provider/R2/R3 run | **166** | **0** | **0** |
| Final R1 HTTP matrix and original five valid turns | **26** | **0** | **0** |
| Supplied review fixtures plus multiple-exclusion copy | **9** | **0** | **0** |

The initial run exposed the uncertain `perhaps` case, which was corrected within the same R1 boundary, and a sandboxed archive integration timeout. The latter passed with loopback access; no timeout or assertion was relaxed. Final runs overlap: the frontend/backend set contains **410 passing cases**, and reruns must not be added as unique coverage. The copied review fixture also repeats R2/R3 checks.

`pnpm typecheck` and `git diff --check` passed. Security tests cover protected success/failure/cancellation diagnostics, structured withholding, deterministic backend authorization and session isolation. R2 mixed routing and R3 retry accounting pass unchanged, including the 100-token retry reproduction and restart consistency. No paid requests were executed.

## Inventory and limits

| Identical Git counting convention | Before | After |
|---|---:|---:|
| Modified tracked files | 85 | 85 |
| Collapsed untracked entries | 21 | 21 |
| Expanded untracked files | 160 | 161 |
| Staged paths | 0 | 0 |

Branch remains `d25`; HEAD remains `d3f98b00c095c7cf00f5a6ea6df5399def60332d`. Counts include all pre-existing work. Nothing was deleted, staged, committed, merged or pushed.

Validation is deliberately conservative and deterministic, not unrestricted natural-language interpretation. Non-verbatim paraphrases or unsupported/ambiguous restriction forms may require clarification. Live model extraction and expiry-versus-capacity reconstruction quality were not evaluated. The known expired OpenCode Console token remains untouched.

## Runtime

Only the Day 25 frontend/backend process was restarted after verification (PID 65458 → 70405). **http://127.0.0.1:15173** reports ready, with normal real-provider transports and credential adapter active. Backend listens on 16354. No mock verification server was left active. The existing database and document/index state were retained; record counts and identity/revision metadata matched before and after restart. Credential/secret tables were excluded from inspection, and unrelated Qdrant infrastructure was not restarted. Runtime evidence is `/private/tmp/d25-final-r1/restart-preservation.json`.

Development work stops here. No independent Code Review, Live QA or release was initiated.
