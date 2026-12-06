# Original requirements-to-tests traceability

Results below are independent executions. “Partial” means the acceptance criterion is not fully satisfied; it is not counted as passed.

| Original requirement | Verification | Result / evidence |
|---|---|---|
| Maintain conversation history | Both scenarios; reload; backend restart; exact table hashes | PASS for committed messages and diagnostic snapshots. 19 turns committed; 5 failed. `live-*.json`, `ui-history.json`, final fingerprints. |
| Retrieve relevant knowledge through RAG | All 10 contextual queries, vector/BM25/hybrid, selection and threshold | PASS retrieval mechanics; actual-query evidence success 10/10. Wrong antecedent in cache.05 limits semantic relevance. |
| Generate evidence-grounded answers | Independent semantic review of live answers against corpus | PARTIAL: grounded claims generally supported, but cache.05 answers the wrong question; cache.11 cannot answer from existing memory. |
| Provide valid source citations | Exact quote validation, source IDs, tooltips, chunk navigation and highlights | PASS for displayed contextual citations. Literal and answer-claim support 100%; citation validity does not imply correct user-intent resolution. Invalid quotation in cache.11 was safely withheld. |
| Reconstruct incomplete contextual questions | Five dependent questions per scenario; actual output vs frozen expected antecedents | FAIL: 9/10 semantic success. cache.05 uses capacity instead of expiry (D25-QA-03). Complete questions tested without reconstruction. Original ERR-42 regression passes. |
| Preserve conversation goals and constraints | Task records before/after all 24 messages; update turns | FAIL: both updates return 422, so obsolete version / missing production-only constraint persist (D25-QA-02). Contextual turns before updates retain goals and constraints. |
| Integrate existing task memory | Actual memory extraction, task cards, goal recall, current-constraints recall | FAIL: five valid turns rejected; cache.11 goes through RAG instead of task memory (D25-QA-04). |
| Support long conversational scenarios | Both complete 12-message input sequences; existing memory/context regression suites | PARTIAL: all 24 inputs executed once; 19 HTTP completions, 17 requirement-correct outcomes. Full-window live stress was not run. |
| Correctly handle updated requirements | retention.08 and cache.08; subsequent memory and answers | FAIL: 0/2 updates accepted; previous version remains active. |
| Reproducibly compare original and reconstructed queries | Versioned corpus hash/offset/chunk mapping checks; original / actual / oracle replays | PASS. Original 70%, oracle 100%, actual-query retrieval 100%, actual semantic reconstruction 90%. `evaluation-results.json`. |

## Extended coverage requested by the owner

| Area | Coverage and limits |
|---|---|
| Standalone/internal pronouns/missing context | Independently executed backend detection/clarification tests, including “What is ERR-42 retention and how long does it last?”; live complete questions remained unchanged. |
| Related follow-ups/topic changes/conflicting history | Both real scenarios; cache expiry/capacity antecedent failed; retention topic-change turns 09/10 failed memory validation; version change failed. |
| Unsupported evidence | cache.12 abstained without fabricated citations. retention.12 failed before a safe model answer could commit. |
| Query Analysis and RAG toggles | Real lexical analysis-on, vector/hybrid analysis-off, RAG-disabled answer; all mode/toggle combinations in synthetic regressions. Per-session settings and shared authority tested through actual outgoing UI payload and reload/restart. |
| Retrieval configuration | Vector/BM25/hybrid and RRF; Top K, threshold, selected documents and both chunking strategies in automated suites. Actual live corpus used Fixed Size 500/0. Historical snapshots retain effective settings. |
| Citations/history | Both live citation dialogs; 5 isolated real answer histories byte-identical after source regeneration and deletion. No owner source was deleted. |
| Memory strategies/budgets/isolation | 96 adjacent tests include context workspaces, sliding memory, MCP memory, task routing, retries, bounded concurrency, restart fences and authorization. Two real sessions remain isolated. No live full-context-window exhaustion test. |
| MCP/Add Tools | Actual Add Tools empty state; local isolated MCP integration and authorization tests. No real external MCP connection was configured; that live coverage is blocked. |
| Failure/cancellation | Provider 402 and memory 422/503 failures observed live; synthetic timeout/retry/partial-tool/cancellation regressions executed. Actual Chat exposes no cancel/stop control, so interactive cancellation during reconstruction/retrieval is blocked. No paid request deliberately interrupted. |
| UI | Actual Connections/Chat/Q&A/settings/documents, provider selector, stats/details, citations, navigation, desktop 1560×1100 and narrow 480×1000; no page exceptions in final browser runs. Error/loading states use a clearly labeled intercepted submission, not a live provider failure. |
