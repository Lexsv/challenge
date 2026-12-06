# Week 5 — RAG Knowledge Base Laboratory

An educational application for comparing retrieval strategies and building cited,
multi-turn conversations over a local document collection. Days 21–25 share this
`d21/` project; earlier chat, memory, MCP and scheduler labs remain available.
The owner accepted the current functionality and UI as a **bounded educational
MVP**. Strict frozen QA criteria were not fully met; this is not a production-ready
system or a guarantee of answer accuracy.

## Implemented functionality by day

| Day | Implemented scope |
| --- | --- |
| 21 | Document ingestion and normalization; Fixed Size and Structure-based chunking; manual approval; OpenAI embeddings and Qdrant indexing; cited Q&A; interactive 3D vector exploration. |
| 22 | RAG evaluation and knowledge-base UI refinements within the Day 21 project, including document, chunk and indexing inspection. |
| 23 | SQLite FTS5/BM25 lexical search, vector similarity filtering and Hybrid Search with Reciprocal Rank Fusion; independent Top K controls, execution history and EN/RU comparisons. |
| 24 | Structured citations with literal quotation validation, insufficient-evidence handling and optional Query Analysis; historical source inspection and comparative evaluation. |
| 25 | Conversational RAG, contextual EN/RU reconstruction, topic references and clarification; Task Memory and durable sessions; message-level execution details and usage accounting. |

In **Labs → Week 5**, use **Q&A** to select the shared retrieval configuration.
**Chat** uses that configuration with session-specific RAG, Query Analysis and
document selection. New chat sessions enable RAG by default; existing preferences
are preserved. Query Analysis remains off by default. Each answer's **Execution
details** button opens its saved diagnostics and cited chunks. Session Stats keeps
provider totals and the Session Summary without duplicate answer previews.

## Architecture

```mermaid
flowchart LR
    Upload[Documents] --> Prepare[Extract, normalize and chunk]
    Prepare --> Approve[Manual approval]
    Approve --> SQLite[(SQLite: text, eligibility and FTS5)]
    Approve --> Embed[Confirmed embedding generation]
    Embed --> Qdrant[(Qdrant vectors)]
    Chat[Conversation and task context] --> Rewrite[Contextual reconstruction when needed]
    Rewrite --> Retrieve[Vector, lexical or hybrid retrieval]
    SQLite --> Retrieve
    Qdrant --> Retrieve
    Retrieve --> Answer[Answer generation]
    Answer --> Validate[Citation and disclosure validation]
    Validate --> History[Saved response, evidence and usage]
```

React presents the UI; the Node backend owns orchestration, authorization and
persistence. SQLite is authoritative for document eligibility, sessions, memory
and history; Qdrant stores vectors. The existing three-layer memory strategy
combines recent context, summaries and durable facts/task cards. Model proposals
must pass deterministic validation before memory changes are committed. Supported
LLM providers are **OpenAI** and **OpenCode Console**.

## Technology stack

TypeScript, React 19, Material UI 7, Vite 7, Node.js with built-in SQLite,
Qdrant, LangChain Text Splitters, Vitest and Node's test runner. The 3D Explorer
uses Three.js, React Three Fiber and UMAP. Exact dependency versions are recorded
in [package.json](package.json) and [pnpm-lock.yaml](pnpm-lock.yaml).

## Installation and configuration

Prerequisites: Node.js **24.12+**, pnpm compatible with the checked-in lockfile,
and macOS Keychain for the default native credential store. The release environment
uses Node 26.13.0 and pnpm 12.18.0. Text-based PDF ingestion additionally requires
MuPDF's `mutool` on the backend PATH. Vector indexing/search requires a local
Qdrant service; lexical retrieval does not require embeddings or Qdrant.

```sh
cd d21
pnpm install --frozen-lockfile
```

Configure provider credentials through **Providers**; never commit them. For
Qdrant, supply `QDRANT_URL` (default `http://127.0.0.1:6333`) and `QDRANT_API_KEY`
privately to the backend process. See [local Qdrant setup](docs/technical-reference.md#local-qdrant).

| Optional setting | Behavior |
| --- | --- |
| `D21_DATA_DIR` | Absolute existing data directory; defaults to this project's `data/`. |
| `D21_DATABASE_PATH` | Absolute existing SQLite file; defaults to `data/sessions.sqlite`. Invalid explicit paths fail rather than creating a replacement. |
| `DAY18_KEYCHAIN_NAMESPACE` | Preserves a deployment's custom Keychain namespace. |

Keep the SQLite database, original documents and Qdrant volume together when
moving an installation. Back up existing data before schema migrations. The
[runtime reference](docs/technical-reference.md#external-data-and-safe-verification-startup)
describes the read-only, health-only safe-startup mode.

## Local startup

From `d21/`, start the backend:

```sh
pnpm server
```

In a second terminal:

```sh
pnpm dev
```

Default frontend: **http://127.0.0.1:5185**. Backend: **127.0.0.1:3021**.
Vite proxies API requests to that backend. `pnpm server` optionally loads the
operator-managed `../infrastructure/qdrant/.env` if it exists; that file and
directory are not distributed. Exporting the settings privately also works.

The owner's existing accepted installation is separately configured at
**http://127.0.0.1:15173** and remains running; it is not the fresh-checkout default.
Do not start a second backend against the same active database. New installations
create `data/sessions.sqlite` on first normal startup. Upload, approve and index
synthetic documents before vector RAG; paid provider operations require credentials
and the existing confirmation controls.

## Testing and evaluation

```sh
pnpm test
node --test server/*-integration.mjs server/*.node-test.mjs
pnpm typecheck
pnpm build
node docs/day25/evaluation/run.mjs
```

Regression tests use disposable fixtures and controlled providers. The offline
evaluation checks frozen corpus hashes, evidence spans and chunk mappings without
provider requests. Live evaluation is a separate, explicitly authorized activity.

| Final Day 25 Live QA metric | Before | After |
| --- | ---: | ---: |
| Turns meeting expectations | 27/48 | 35/48 |
| English contextual reconstruction | 9/10 | 10/10 |
| Russian contextual reconstruction | 5/10 | 7/10 |

Expected-chunk retrieval: **12/20 original**, **18/20 reconstructed**, **20/20
oracle** queries. Median turn latency: **4.02 s**; **159,695 tokens**, **76 provider
requests**, approximately **$0.05055** estimated evaluation cost. These are recorded
small-corpus results, not new release-time requests or general reliability claims.
See [Day 25 results and evidence](docs/day25/results.md).

Earlier comparisons: Day 23 scored **79/80 English** and **80/80 Russian** answers.
Day 24 Query Analysis OFF/ON scored **10/10 versus 9/10** answers and **5/5 versus
5/5** abstentions. Detailed configurations and trade-offs remain in the
[Day 23 reports](docs/evaluations/README.md) and
[Day 24 comparison](docs/technical-reference.md#day-24--verified-citations-and-optional-query-analysis).

## Known limitations

- Task Memory can reject valid complex EN/RU declarations or retain stale values
  after rejected updates. Recall cannot recover information never committed.
  See [accepted Task Memory technical debt](docs/day25/task-memory-technical-debt.md).
- Contextual reconstruction can broaden a question, select the wrong antecedent
  or request unnecessary clarification, particularly in Russian topic chains.
- Literal quotation verification checks source text, not semantic entailment.
  Correct-looking answers can be withheld when the model supplies no valid quote.
- OpenCode Console live verification is blocked by the owner's expired token.
  No credentials were changed for submission.
- Existing dependency advisories remain documented in the
  [security follow-up](docs/day25/dependency-advisories.md); no dependency upgrade
  or production-security certification is implied.
- Browser-local RAG preferences are not synchronized across devices. BM25 has no
  stemming; 3D projections are exploratory. Cross-encoder reranking and context
  expansion are outside this MVP.

## Detailed documentation

- [Technical reference archive](docs/technical-reference.md): preserved implementation
  details, architecture diagrams, operational procedures and earlier measurements.
- [Hybrid retrieval](docs/hybrid-search.md), [citations](docs/day24/citations.md)
  and [Query Analysis](docs/day24/query-analysis.md).
- [Conversational RAG flow](docs/day25/conversational-rag.md) and
  [reproducible evaluation package](docs/day25/evaluation/README.md).
- [MCP authorization](docs/mcp-oauth.md) and [resource watches](docs/mcp-resource-watches.md).
