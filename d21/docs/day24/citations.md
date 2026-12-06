# Day 24 citations and immutable history

Development stays in `d21/`. Vector, BM25, Hybrid/RRF, thresholds, dispatch guards
and the existing provider adapters are unchanged. No database migration is needed.

## Response contract

With RAG enabled, the system prompt requests one JSON object:

```json
{
  "outcome": "answer",
  "answer": "The cache expires after 30 minutes [S1].",
  "quotations": [{"ref": "S1", "text": "Cache lifetime: 30 minutes."}]
}
```

The alternative outcome is `insufficient_evidence`. Plain responses without
structured quotations are withheld as insufficient, rather than being presented
as verified. Malformed structured contracts produce an execution error. No
automatic provider retry occurs. RAG OFF retains the ordinary text contract.

Only exact, nonempty string matches in the actual dispatched source are confirmed.
Matching is case-, punctuation-, Unicode- and whitespace-sensitive; it performs no
normalization or semantic inference. Each confirmed quotation stores trusted source
metadata and merged UTF-16 highlight intervals. Each distinct source/quotation pair
is scanned once; duplicate quotation entries retain separate evaluation records and
counts, but do not repeat range storage. Overlapping or adjacent intervals are merged.
Unknown references, empty quotations and nonmatching quotations remain recorded
separately. Failed visible references are recorded separately from failed quotation
entries, including known sources without a verified quotation. Mixed results retain
the original answer and references and display a warning; failed references receive
an unverified indicator rather than verified styling. Without a valid cited quotation, the displayed
answer requests clarification. Explicit abstention is respected even if a quotation
happens to match. Literal matching does **not** establish factual correctness.

Counts use the original model quotation array, including rejected entries. The
unverified percentage is `unconfirmed / original total * 100`; zero quotations
produce a null percentage (not applicable), not a fabricated zero-percent result.
Provider/retrieval errors remain execution failures, distinct from abstention.

Citation recognition uses the same Markdown/GFM parser and shared visible-text rules
as the production renderer. Only canonical `[S1]`, `[S2]`, etc. text in eligible
positions is recognized. Definitions, code, comments, images, authored links and
removed elements cannot provide citations. Ordinary Markdown labels are preserved.
Citation controls are associated with application-generated AST nodes by object
identity; a model-authored fragment destination cannot impersonate a verified control.
The backend reuses parser packages already installed with `react-markdown`; no
new dependency or parser configuration is introduced.

## History and presentation

Existing history JSON snapshots now also retain the original sanitized model text,
quotation validation, offsets and counts. Captured provider Request/Response bodies
remain unchanged and redacted. No snapshot refers to current mutable chunks.
Legacy records honestly show quotation validation as unavailable. Inclusion fallback
applies only when a snapshot lacks inclusion metadata. Modern null inclusion remains
unknown and is not displayed as supplied context; false means excluded. The dialog
reports these states separately without querying current knowledge-base data.

The existing chunk cards show a literal-match check and yellow quotation ranges.
Clicking an inline reference opens and scrolls to its source. History's Details information icon opens a 90%-width Execution details dialog
with Details, Query Analysis, Request, Response and Chunks tabs. The Details tab presents the three
existing metric tables in matching outlined cards; rows expand only their question
and answer. Historical chunk cards hide ranking details but preserve diagnostic
data in the stored snapshot. Citation clicks open Chunks directly. Opening
history performs no LLM, embedding or vector-search request.

## Comparative evaluation

The completed owner-reviewed Query Analysis OFF/ON comparison contains 10
answerable questions and 5 traps per configuration. Results are summarized in the
[project README](../technical-reference.md#day-24--verified-citations-and-optional-query-analysis).
All 30 experimental History records are preserved. The synthetic corpus in
[evaluation.json](evaluation.json) remains a development fixture, not a raw result
archive. Answer correctness and evidence relevance require semantic assessment
independently of literal quotation matching. No paid runs were repeated for release.
