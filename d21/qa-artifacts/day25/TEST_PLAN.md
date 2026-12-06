# Independent Day 25 QA plan

Frozen before live evaluation, 2026-12-04. Branch d25; HEAD d3f98b00c095c7cf00f5a6ea6df5399def60332d plus existing working-tree changes.

1. Provider registry: only OpenAI and OpenCode Console may execute. Unknown and removed IDs must be rejected before transport. Capture before/after UI, real credential presence/status only, no secret reads. Preserve all historical data.
2. Restart: graceful shutdown, no stale listeners, real transports, unchanged pre-existing SQLite records and Qdrant indexes. Both configured providers must verify; provider-side failure is recorded separately.
3. Regression: independently execute existing behavioral frontend/backend suites. Providers in automated security/failure tests are synthetic; do not count these as live LLM security assurance. Check F1–F6 explicitly.
4. Live Qdrant: two existing opt-in tests, in-memory SQLite, uniquely named collections, zero embedding-provider calls.
5. Live evaluation: exactly two prepared 12-message scenarios, one run each, OpenAI gpt-5.6-luna when available. day25-synthetic-v1 corpus, Fixed Size 500/0, lexical Top K 2, Query Analysis off, scenario-specific documents. Keep these identical across original/actual/oracle retrieval comparisons. Record all requests, returned model identifiers, usage, duration, costs and failures.
6. Scoring: expected evidence and goals/constraints are frozen in docs/day25/conversations.json and evaluation/manifest.json. Evidence success requires all expected evidence IDs. Precision = matched expected evidence / retrieved evidence IDs, recall = matched / expected. Reconstructed queries pass semantic review only if antecedent and relevant original intent/details are preserved. Citation correctness requires exact source quotation plus semantic support for the answer claim. Report abstentions and no-citation cases separately. Goal/constraint retention requires current relevant expectations, never superseded values. Do not equate oracle wording with actual model quality.
7. UI: record both complete scenarios in fresh browser contexts; verify Chat, settings, provider selection, citations, chunks/highlights, statistics, diagnostics, reload and narrow layout. Inspect console/request failures. Use actual UI interactions for turns.
8. Additional reliability: isolated tests for failure, cancellation, concurrent sessions, tool permissions, untrusted content, document removal/regeneration. Existing active records cannot be mutated. No implementation fixes.

Any blocked test remains blocked. Paid retries beyond necessary diagnostics are not automatic. No dependency upgrades or new dependencies.
