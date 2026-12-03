# Day 23 comparative RAG evaluations

These are completed, single-pass evaluations, not new release-time requests. Each
language used ten synthetic control questions, two chunking strategies and four
configurations: Vector, Vector with a 0.30 threshold, Lexical (BM25), and Hybrid
(RRF). Each report contains 80 requests. OpenAI `gpt-5.6-terra` generated answers;
`text-embedding-3-small` supplied 1,536-dimensional embeddings. Query Rewrite was
not used and is intentionally deferred until future conversational RAG integration.

| Corpus | Completed | Correct answers | Request errors | Summed app duration | Estimated request cost |
| --- | ---: | ---: | ---: | ---: | ---: |
| [English report](english/report.md) | 80/80 | 79/80 | 0 | 165.61 s | $0.163196 USD |
| [Russian report](russian/report.md) | 80/80 | 80/80 | 0 | 188.49 s | $0.221611 USD |

Costs are estimates based on recorded provider usage and captured application
pricing. Index preparation and separately authorized verification probes are
excluded. Durations above sum application-reported request times, not wall times.

Both strategies used 500-character chunks and 75-character overlap. Standalone
Vector/Lexical Top K was 6. Hybrid used Vector Top K 3, Lexical Top K 3 and Final
Top K 6; its threshold was disabled. The 0.30 threshold applied only to the filtered
Vector configuration.

- English: Fixed Size / Lexical missed Q04; every other configuration scored 10/10.
  Among configurations with 10/10 accuracy, Structure-based / filtered Vector had
  the fewest irrelevant context chunks (23).
- Russian: every configuration scored 10/10 for hits, complete evidence and answer
  correctness, with no degraded or insufficient responses. Fixed Size / Hybrid
  had the fewest irrelevant context chunks (25). Structure-based / Hybrid had the
  lowest estimated request cost ($0.021834), while Structure-based / Lexical had
  the shortest summed application duration (17.56 s).

Evidence scoring used the chunks actually included in model context. Answer
correctness was assessed separately against required facts. These small synthetic
corpora and one run per condition do not establish a universal ranking or measured
variance. Global BM25 corpus statistics and unicode61 tokenization remain relevant
limitations; English/Russian absolute timings and costs are not controlled
cross-language comparisons.

Each language directory includes its sanitized report, aggregate JSON summary and
completed 80-row results as JSON. CSV cells are preserved as strings, including
original multiline answers; this avoids modifying captured Markdown whitespace.
The original CSVs remain unchanged in the external archives. The complete original
archives, raw traces, prepared source data and evidence maps remain outside Git
and were preserved during release.
