# Hybrid Search

The Q&A retrieval selector supports Vector (the default), Lexical and Hybrid
Search. Switching modes preserves each mode's Top K settings and the vector
similarity threshold. Hybrid defaults to Vector Top K 3, Lexical Top K 3 and
Final Top K 5. Each limit independently accepts 1–20. Final Top K is a maximum.

Hybrid sends the original question, document selection and chunking strategy
to both existing retrieval services. Searches overlap while vector I/O is
pending. Approved documents do not need a vector index to contribute lexical
results. No document embeddings or indexing operations are initiated.

`server/knowledge-rrf.mjs` merges by Chunk ID using equal-weight
`1 / (60 + rank)` contributions, with one-based ranks. A chunk contributes at
most once per mechanism. Results sort by descending RRF score, then binary
Chunk ID order. Raw cosine and BM25 scores are retained separately; they are
never added, normalized or included in RRF/cosine averages interchangeably.

SQLite approval and integrity checks filter the merged pool before Final Top K
and again during context construction. If approval changes, remaining candidates
can replace removed selections. Guarded provider dispatch holds the existing
SQLite write lock through transport invocation and rechecks vector receipts
inside that lock. Shared validation, SQLite and context failures stop dispatch.

Independent outcomes distinguish `success` (matches), `empty` and `failed`.
Only explicitly recognized network, timeout, remote-response or configuration
failures, or an unavailable derived FTS service, can degrade to the other
mechanism. Adapter contracts and unexpected exceptions fail closed. Conversational
provider/model and context-budget settings are validated locally before retrieval;
this preflight makes no discovery, credential or provider requests. Existing Qdrant (12 seconds) and embedding
transport (90 seconds) timeouts remain in effect. Empty results are not service
failures. No conversational provider is invoked when no eligible context remains;
both mechanism failures return HTTP 503 with an explicit warning.

The answer displays degradation warnings and expandable retrieved-chunk cards.
Each card identifies its actual Vector and/or BM25 provenance and retains original
ranks, cosine/BM25/RRF scores, citation references and context inclusion. The large
candidate comparison table is no longer mounted below Q&A results. Complete
candidate diagnostics, including candidates outside Final Top K, remain in the
response and stored snapshots. Missing values remain unavailable.
History retains the requested mode, independent limits, threshold,
outcomes, counts, warning and candidate snapshots in existing JSON records. Legacy
records without a mode remain vector records. Included candidate references are
mapped to the actual dispatched context; other candidates claim no citation
reference. No schema migration is required.

Request statistics use the same compact Metric/Value tables as History, with
configuration, token usage, retrieval and performance blocks. Hybrid search timing
is the existing combined retrieval-stage measurement. Reported usage, cosine,
BM25 and RRF scores are not interchangeable. Completed English and Russian
comparisons are documented in [the evaluation reports](evaluations/README.md).

Query Rewrite is intentionally deferred until future conversational RAG integration.

Global BM25 corpus statistics, unicode61 tokenization, conservative FTS schema
validation and backlog diagnostic D23-QA-001 remain unchanged. Live Qdrant/network
and browser QA are separate from the isolated mocked regression suites.

Focused verification:

```sh
node --test server/knowledge-hybrid.node-test.mjs
pnpm test
pnpm typecheck
git diff --check
```
