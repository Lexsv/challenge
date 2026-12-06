# Day 25 — Results and educational submission

The owner completed manual acceptance of the current functionality and UI.
Week 5 is accepted as a **bounded educational MVP**. The final independent Live
QA verdict remains **QA FAILED against the strict frozen criteria**; acceptance
does not override those measurements or establish production readiness.

## Implemented functionality

Chat combines conversational RAG with durable multi-turn sessions, selected task
memory, contextual question reconstruction, references to earlier topics and
clarification when context is insufficient. Reconstruction supplies the question
used for retrieval and answer generation. EN/RU clarification and insufficient-
evidence responses follow the user's language. Citation controls open saved
source chunks; literal quotation validation can withhold unsupported responses.

The existing three-layer memory architecture retains recent context, summaries
and durable facts/task cards. Explicit writes and clarification replies pass
deterministic authorization and validation; failed writes preserve committed
memory. This describes the contract, not universal natural-language reliability.

Persistent history associates each response with its original settings, sources,
reconstruction and usage. Session accounting includes known failed/retried calls.
The final UI removes duplicate response previews from Session Stats and accesses
Execution Details from the corresponding conversation message. Newly created
chats default to RAG ON; saved per-session choices remain intact. Query Analysis
is independently optional and defaults OFF.

## Recorded final Live QA

Four frozen conversations of 12 turns each were executed once against OpenAI
`gpt-5.6-luna`. Configuration: lexical BM25, Fixed Size 500 characters, zero
overlap, Top K 2, Query Analysis OFF and explicit synthetic-document scope.
No paid requests were repeated during release verification.

| Metric | Before | After |
| --- | ---: | ---: |
| Overall turns meeting expectations | 27/48 | 35/48 |
| English contextual reconstruction | 9/10 | 10/10 |
| Russian contextual reconstruction | 5/10 | 7/10 |

| Additional final measure | Result |
| --- | ---: |
| Expected-chunk retrieval, original queries | 12/20 |
| Expected-chunk retrieval, reconstructed/actual queries | 18/20 |
| Expected-chunk retrieval, oracle queries | 20/20 |
| Median turn latency | 4.02 seconds |
| Total tokens | 159,695 |
| Provider requests | 76 |
| Estimated evaluation cost | $0.05055 |

“Actual” queries use the original text when no reconstruction occurred. Oracle
queries are expected standalone questions, not model outputs. Retrieval hit rate
is separate from answer correctness. Costs are estimates ($0.05054626 before
rounding), not billing receipts. The final run had 45 HTTP 200 responses and three
HTTP 422 responses; HTTP success alone was not counted as semantic success.

The English TTL-versus-capacity regression passed in this run. All 48 accounting
snapshots reconciled with deduplicated usage receipts, and all four session totals
matched. English history/memory/usage survived a disposable-backend restart;
Russian sessions were verified by fresh fetch and browser reopening. These
bounded observations do not guarantee performance on other models or corpora.

## Accepted limitations and Technical Debt

- **Task Memory (P2):** legitimate initialization and requirement updates can be
  rejected; later recall can reflect stale or partial committed state. The final
  run still rejected the English retention initialization and English/Russian
  cache updates. No historical facts were fabricated or retroactively repaired.
  [Technical Debt](task-memory-technical-debt.md) records the supported boundary.
- **Contextual reconstruction (P2):** Russian cache chains can broaden TTL into
  general settings or request unnecessary clarification. Three of ten Russian
  contextual reconstructions missed the frozen semantic criterion.
- **Answers and citations (P3):** exact quotation matching does not establish
  semantic entailment. A valid quote may support an incidental fact rather than
  the requested attribute. Missing/non-verbatim quotations can cause withholding
  even when the relevant chunk was retrieved.
- **Provider coverage:** OpenCode Console remains blocked by the owner's expired
  token; no token or authentication architecture was changed.
- **Dependencies:** the existing [advisory follow-up](dependency-advisories.md)
  remains open. No production-security certification or dependency upgrade is
  implied by this submission.

## Evidence and reproducibility

- [Original evidence index](../../qa-artifacts/README.md), with frozen reports,
  metrics, transcripts, source snapshots and screenshots. Historical conclusions
  and local-path references are preserved; use the index's portable links.
- [Final assessment](../../qa-artifacts/day25-educational-mvp/QA_REPORT.md) and
  [metrics](../../qa-artifacts/day25-educational-mvp/metrics.json).
- [Previous assessment](../../qa-artifacts/day25-final-live/QA_REPORT.md) and
  [metrics](../../qa-artifacts/day25-final-live/metrics.json).
- [Offline evaluation](evaluation/README.md), [fixed corpus and mappings](evaluation/manifest.json)
  and [English scenario definitions](conversations.json).

Controlled regression tests verify deterministic contracts and security boundaries;
they do not certify live semantic accuracy. The original QA inputs and scoring
criteria were not changed for submission. Release verification introduces no new
Live QA or architectural development cycle.

## Release verification

The final development run passed 1,866 frontend tests and 949 backend tests;
two opt-in live-Qdrant tests were skipped. TypeScript, production build, offline
reproducibility and Git whitespace checks passed. The build retains its existing
large-bundle warning.

A release check caught Day 25 replay payloads appearing in ordinary Week 4 error
diagnostics. Replay capture is now restricted to the conversational RAG pipeline;
ordinary chat retains its content-free reason/usage contract. Exact diagnostic
assertions and all forbidden-text checks pass for persisted errors, HTTP responses
and execution journals. Protected Day 25 replay tests also pass. The history
restart timeout did not reproduce in isolation or in the sequential full frontend
run; its five-second limit and implementation remain unchanged.
