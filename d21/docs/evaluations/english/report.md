# Day 23 Task 40 — Real-provider RAG comparison

**80/80 planned requests executed.** 0 recorded request errors. Each question ran once per strategy and configuration.

Frontend http://127.0.0.1:15173, backend http://127.0.0.1:16354, real Qdrant http://127.0.0.1:16353. The existing services, benchmark documents, both indexes and application history were left running and available.

## Settings

- OpenAI conversational model selected in the mounted application and used throughout: `gpt-5.6-terra`. Embedding model: `text-embedding-3-small` at 1,536 dimensions. The application reported a 768-token maximum for conversational output.
- Both chunkers used maximum input 1,000,000 characters, size 500 and overlap 75. Fixed Size used an empty separator setting. Structure-based used Document-aware separators.
- Only the three Markdown documents were uploaded. The three document IDs were explicitly scoped in every request. The questions were used as prompts, and the answer key was used only for scoring.
- Vector Top K 6 with threshold off or 0.30, Lexical Top K 6, and Hybrid limits 3 vector / 3 lexical / 6 final with threshold off. The vector threshold is applied to candidate retrieval, so it can return fewer than six candidates.
- Real Qdrant counts scoped to the benchmark: 12 Fixed Size and 10 Structure-based points. SQLite reported all six jobs Indexed. Index preparation generated 1,862 embedding tokens, estimated at $0.00003724. Two separately authorized verification probes used six embedding tokens each, estimated at $0.00000024 combined. These costs are excluded from the comparison table.

## Results

| Strategy | Configuration | Evidence / 10 | Correct / 10 | Relevant | Irrelevant | App time (s) | Estimated USD |
|---|---|---:|---:|---:|---:|---:|---:|
| Fixed Size | Vector | 10 | 10 | 13 | 47 | 23.55 | 0.023658 |
| Fixed Size | Vector + 0.30 filter | 10 | 10 | 13 | 24 | 23.25 | 0.017586 |
| Fixed Size | Lexical | 9 | 9 | 12 | 44 | 15.13 | 0.021858 |
| Fixed Size | Hybrid | 10 | 10 | 13 | 28 | 21.81 | 0.018718 |
| Structure-based | Vector | 10 | 10 | 12 | 48 | 22.34 | 0.023818 |
| Structure-based | Vector + 0.30 filter | 10 | 10 | 11 | 23 | 21.61 | 0.016568 |
| Structure-based | Lexical | 10 | 10 | 12 | 44 | 15.02 | 0.022358 |
| Structure-based | Hybrid | 10 | 10 | 12 | 29 | 22.91 | 0.018630 |

Total app-reported request time was 165.61 seconds. Estimated request cost was $0.163196 USD. Costs come from provider-reported usage and the application’s pricing snapshot. They are estimates, and the table uses summed server durations.

## Comparison

Best accuracy was 10/10 correct with 10/10 evidence hits.  Tied configurations: Fixed Size / Vector, Fixed Size / Vector + 0.30 filter, Fixed Size / Hybrid, Structure-based / Vector, Structure-based / Vector + 0.30 filter, Structure-based / Lexical, Structure-based / Hybrid.
Among those accuracy leaders, **Structure-based / Vector + 0.30 filter** had the fewest irrelevant context chunks (23).
Fixed Size: applying 0.30 reduced final context chunks from 60 to 37 and changed evidence hits from 10/10 to 10/10.
Structure-based: applying 0.30 reduced final context chunks from 60 to 34 and changed evidence hits from 10/10 to 10/10.

### Misses

- Fixed Size / Lexical / Q04. Evidence missing or incomplete, answer incorrect or insufficient. History ID `0be3d4f3-9769-4a07-b6b7-6b83cdb92e59`.

## Scoring and evidence

Evidence was scored on chunks actually included in the conversational context. A chunk was relevant if it contributed an answer-key fact, even if it also contained unrelated text. Split facts had to be present collectively. The answer was scored independently for all required facts and material contradictions. Insufficient responses count as misses. Original retrieval diagnostics, context, source references, token usage, estimated cost, timings and history IDs are preserved per row.

This is a single pass over ten synthetic control questions. Scores and rankings are specific to the corpus, scope, models and settings above. No Query Rewrite was used.

- [Completed 80-request records (lossless JSON export)](results.json)
- [Recorded summary](summary.json)

The complete raw traces, evidence map, prepared data, service verification and original report remain in the owner’s external evaluation archive. Runtime logs, local database files and credentials are not part of this release.
