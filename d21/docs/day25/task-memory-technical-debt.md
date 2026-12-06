# Day 25 Task Memory technical debt

Task Memory is frozen for the final Conversational RAG correction cycle. Its
three-layer architecture, extraction contract, deterministic validation and
pending-write authorization must remain unchanged.

## Known semantic limits

- EN/RU intent detection and clarification selection support bounded language.
  Unfamiliar wording can require a fresh explicit update instead of resuming a
  pending write. A task mention alone is not write authorization.
- Goal/constraint compatibility and whole-instruction validation deliberately
  reject unsupported or ambiguous constructions. These safeguards can reject
  legitimate complex natural-language declarations; do not bypass them to obtain
  HTTP success.
- Model extraction can omit or misinterpret semantic detail despite structurally
  valid output. Controlled conversation replays establish specific contracts,
  not universal linguistic correctness or live-model accuracy.
- A task's review environment is distinct from a service policy's applicability.
  Answer generation must not infer that an excluded review environment is exempt
  from documented policy.
- Historical sessions with rejected initial writes still lack those goals or
  constraints. Later implementation fixes do not reconstruct missing history or
  authorize retroactive writes. Never fabricate absent memory during recall.

The December 5 Live QA report records initial goal/update failures and partial
recall. Subsequent deterministic corrections addressed confirmed validation and
pending-write defects; they do not retroactively change that evidence or certify
all future live extractions.

## Deferred verification

A future, explicitly authorized bounded pilot should assert actual saved goals,
complete restrictions, replacement history, recall, ambiguous-target handling and
persistence from empty sessions in both languages. Keep all frozen evaluation
inputs and criteria. Treat probabilistic semantic quality separately from
citation correctness, HTTP completion and deterministic authorization. No new
memory architecture, classifier or additional LLM stage is approved by this note.
