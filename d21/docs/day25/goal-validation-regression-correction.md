# Day 25 — Goal initialization validation regression

Development verification only; no independent review, Live QA, or release was initiated. Developer skill loaded; branch `d25`. Existing changes and data were preserved.

## Root cause and correction

The initializer at the old mapper line 75 returned before whole-instruction restriction validation. Exact copying of a goal, plus absence of known negation words, was treated as proof that its associated scope was compatible. This accepted both `audit production only` with `Constraint: staging` and the equivalent Russian instruction. The shortcut also applied only to scalar scope edits, leaving other proposal representations outside that check.

Removed the initializer exception. Every write update now invokes `completeGoalContext` on the original instruction before iterating edits or selecting their evidence. It:

- Detects the complete explicit goal declaration independently of proposed evidence; rejects unsupported goal syntax and multiple/relocated declarations.
- Requires the complete goal to be represented by the task description or a supported existing-task goal edit.
- Uses a closed, positive MVP objective grammar: supported task actions, neutral technical task nouns, product/version identifiers and quoted names. Unknown modifiers/qualifiers fail closed. This does not add exclusions for `only` or `только`.
- Rejects associated clauses that refer back to the goal's action or subject, using existing topic-word normalization, when independence cannot be established.
- Requires every associated clause to be represented completely by an edit, with its original evidence and value. Notes, alternative fields, shortened evidence, and empty edit lists cannot bypass this check.
- Passes the remaining restriction clauses through the existing scalar polarity, complete-context, ownership, evidence and transition validators. All persistence remains provisional until the existing invariant checks and transaction commit.

The correction stays inside the existing mapper. No new validation service, provider call, agent, dependency, schema, migration, or memory layer was introduced. Repair, diagnostics, intent routing, clarification and accounting implementations were unchanged.

## Reproductions and verification

| Check | Before | After |
|---|---|---|
| `Remember my goal is to audit production only. Constraint: staging.` | HTTP 200; contradictory scope persisted after restart | HTTP 422; no memory change, including after restart |
| `Запомни: моя цель — проверить только production. Ограничение: staging.` | HTTP 200; contradictory scope persisted after restart | HTTP 422; no memory change, including after restart |
| Same contradictions represented as scope, requirement, note, or omitted edits | Initialization boundary did not uniformly validate them | Eight HTTP regressions reject and preserve unrelated existing memory across restart |
| Supported compatible compound declarations | Supported | Remain supported in EN/RU; complete goals and restrictions retained |
| Requirement replacement/repeated compatible initialization | Supported | Pass; unrelated fields retained |

Added 34 mapper/domain cases and eight HTTP cases. Bounded negatives cover exclusive wording, leading/trailing exclusion, action conflicts, unknown qualifiers, shortened evidence, and omitted constraints. Positives vary task actions, identifiers, quoted names, multiple allowed/excluded values and languages. Existing assertions were not weakened.

Final results:

- **364/364** memory/domain tests in 15 files.
- **229/229** backend tests in eight files: R1–R3, clarification lifecycle, repair, diagnostic filtering, safe error persistence, restart, session isolation, deterministic authorization, provider rejection, failed/cancelled/partial usage and offline evaluation reproducibility.
- **9/9** unchanged independent-review fixtures replayed as development regressions. These include all **48 frozen EN/RU turns** with assertions on effective current memory, updates, unrelated fields, answer context, recall, usage and restart.
- **12/12** focused HTTP tests rerun after strengthening the repository's frozen replay assertions. All 48 turns also pass those stronger current-field assertions. This rerun overlaps the backend suite.
- TypeScript validation and `git diff --check`: pass. Final failed/skipped/blocked automated tests: **0/0/0**.

Pre-correction acceptance fixtures failed as expected (two failures), confirming both defects before editing. Logs, original source copies, hashes, task-only diff and inventories are in `/private/tmp/d25-goal-validation/`: `before.tap`, `domain.log`, `backend.log`, `review-fixtures-final.tap`, `final-state-assertions.tap`, `typecheck.log`, `hashes-before.json`, `hashes-after.json`, and `cycle.patch`. Frozen inputs and previous QA evidence were not modified.

## Scope, limitations and runtime

Modified only:

1. `src/memory-proposal-mapper.ts` — replace the initializer bypass with pre-edit whole-instruction validation.
2. `src/task-memory-integration.test.ts` — bounded positive/negative and replacement regressions.
3. `server/conversational-rag.node-test.mjs` — bypass-channel HTTP persistence tests and stronger frozen memory-state assertions.
4. `docs/day25/goal-validation-regression-correction.md` — this report (new).

This is a conservative supported-language boundary, not general natural-language inference. Qualified goals or unfamiliar vocabulary may be rejected even when a human could establish compatibility; dependent clauses require clarification rather than automatic reconciliation. The grammar and lexical independence checks do not claim universal semantic correctness. No live LLM quality measurement was performed. OpenCode Console's owner-confirmed expired token remains an environmental limitation; credentials were untouched.

Normal real-provider runtime restored at `http://127.0.0.1:15173` (backend 16354), PID **88660**. Only the Day 25 app was restarted. Existing non-secret database identity/revision/count fingerprints matched before and after; no mock test listener remains. Evidence: `restart-preservation.json`. No paid requests were executed.

Git inventory (identical porcelain conventions): before **85 modified tracked / 22 collapsed untracked / 191 expanded untracked / 0 staged**; after **85 / 22 / 192 / 0**. No staging, commits, merges, or pushes.
