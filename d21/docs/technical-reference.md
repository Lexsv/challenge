# Technical reference archive — Days 21–25

This is the complete pre-submission project README, retained for implementation details, diagrams, operational contracts and historical measurements. It records earlier defaults and point-in-time claims. For current behavior, startup instructions and accepted limitations, use the [project overview](../README.md) and [Day 25 results](day25/results.md).

# Week 5 — Days 21–24

Days 21–24 share this existing `d21/` project. The shared [application configuration](../src/app-config.ts) centrally defines all five laboratory week names and day ranges; selectors, headers, page titles and related labels derive from it. The stable project identity remains `day21`. The first four labs, including Week 4 multi-server MCP chat, remain available. Local development uses a separate browser origin, API listener and database for this project.

Week 4 lets a chat use tools from several MCP servers in one conversation. Register connections in **Plugins**, then choose which ones the chat can use.

## Week 5 Knowledge Base

Open **Labs → Week 5 → Add Documents** to ingest Markdown, README, text, source code or text-based PDFs. Each file is validated separately. Originals live under `data/knowledge-base/originals/`, with metadata and separate extracted and normalized representations in the application SQLite database. Expand a file in **Documents** to see processing status, technical preflight, read-only previews and PDF page references. A Ready document is eligible for chunk generation. **Add Document** prepares a file. **Add & Generate Chunks** also queues either or both strategies, with separate approval and indexing. **Generate missing chunks** skips existing valid batches.

Text and code support UTF-8 and BOM-marked UTF-16. PDF extraction requires MuPDF’s `mutool` executable on the backend PATH. The backend container recipe includes `mupdf-tools`. Upload limits are 8 MiB and one million extracted or normalized Unicode characters. In **Chunks**, select a Ready document or All Documents, choose Fixed Size or Structure-based, and generate a batch. The experimental defaults are 500 Unicode characters and 75 characters of overlap. Expand a chunk to inspect source offsets, warnings and exact duplicates. Review and approve each document and strategy independently. **Statistics** compares persisted results. In **Embeddings and indexing**, verify the OpenAI embedding connection, review the token and cost estimate, and confirm to index an approved batch. Fixed Size and Structure-based use separate persistent local Qdrant collections. Explicit backend reconciliation repairs their points using SQLite approval and cached embeddings; the compact main card does not expose technical maintenance controls. In **Answer**, choose a conversational provider and model and submit one question at a time. **Searchable documents** selects all verified documents or a filename-filtered subset for the chosen strategy. An empty selection disables RAG submission. **Enable RAG** searches the selected active, approved index and shows ranked chunks, citations, usage and cost estimates. Switching it off sends only the question to the conversational provider. The initial search uses the Structure-based index, Top K 5 and no minimum Cosine score. See the Local Qdrant section for setup and copy-forward instructions. The reusable [synthetic retail corpus](../examples/knowledge-base/README.md) is separate from the live collection.

## RAG architecture and processing

```mermaid
flowchart LR
    A[Upload] --> B[Extract and normalize]
    B --> C[Preflight and SQLite]
    C --> D[Fixed Size or Structure-based chunks]
    D --> E[Integrity and quality checks]
    E --> F[Manual approval]
    F --> G[Cost confirmation]
    G --> H[OpenAI embeddings and cache]
    H --> I[Verified Qdrant index]
    Q[Question] --> J[Query embedding]
    I --> K[Filtered vector search]
    J --> K
    K --> L[Untrusted source context]
    L --> M[Answer and citations]
```

Documents transition through upload, extraction, normalization and validation to Ready or Failed. Ready means preparation succeeded. Each strategy generates an independent, integrity-checked batch that requires manual approval. Indexing requires a verified embedding connection and explicit confirmation of the estimate. SQLite records documents, batches, approvals, embedding cache entries and indexing jobs. Qdrant stores vectors and source payloads. Document removal coordinates its recorded points and local records.

Fixed Size uses deterministic Unicode character windows and exact overlap. Structure-based uses `@langchain/textsplitters` with document-aware boundaries and best-effort structure preservation. Both default to 500 characters with 75 characters overlap. Generation records normalized-text offsets, sizes and actual overlap. Structural checks report potential broken sentences, paragraphs, functions, code blocks, tables and lists. Context checks include heading, signature, table and list context. Exact duplicate occurrences are retained. Warnings are deterministic indicators, and assessment support varies by document type.

The default embedding model is OpenAI `text-embedding-3-small` with 1,536 dimensions and Cosine distance. Exact matching content can reuse cached embeddings while retaining separate point IDs. The fixed and structured indexes use `challenge_kb_fixed` and `challenge_kb_structured`. Existing incompatible collection contracts require explicit migration. Keep the SQLite database, original files and Qdrant volume together when moving an installation.

### Approval and manual index reconciliation

SQLite owns chunk eligibility. Pending and excluded chunks are filtered from retrieval immediately, even before their physical points are removed. The explicit `POST /api/knowledge/index/reconcile` operation requires confirmation and operates on the selected documents and strategy (both strategies in comparison mode). It removes only known obsolete points with matching ownership, verifies approved points, and restores missing points from valid cached embeddings. It makes no provider requests. Missing embeddings require explicit generation or confirmed indexing, followed by reconciliation.

Each `kb_index_manifest` row records a point intent and a `verified` receipt. Normal initialization adds this column to legacy databases transactionally and retains receipts only for complete legacy manifests. Safe verification startup requires the upgraded schema and performs no migration. Existing databases must pass safe schema verification before use; required migrations need a backup and explicit operational approval. The release procedure does not migrate production data.

`kb_vector_cleanup` retains point identifiers and ownership independently of documents, batches and jobs. Write intents are recorded before upsert; retirement triggers also capture old chunk and manifest IDs. Successful cleanup keeps these receipts because a timed-out request may complete later. Explicit cleanup retries recorded points; `POST /api/knowledge/index/cleanup` also accepts `documents` (including deleted document IDs) and `strategy`, with `confirm: true`. Current approved points are protected. Receipts are intentionally retained without automatic expiration; their growth requires a future explicit retention decision.

Vector removal is SQLite-first. Approval changes invalidate the affected per-point receipt, update job counts and retain its cleanup identifier in the same transaction. Reapproval stays unindexed until explicitly verified. Direct cleanup claims the affected jobs, invalidates targeted receipts and commits all selected ownership groups before making any vector-store request. A failed preparation rolls back without remote deletion; failed or timed-out Qdrant deletions retain the committed SQLite eligibility and journal for explicit retry. Confirmed groups retire obsolete manifest entries, while other verified chunks remain usable.

Cleanup groups identifiers by document, batch, strategy, source and embedding space. Each collection/profile is validated once per pass, and deletions reuse the existing 64-point paging. The isolated 2,000-receipt regression uses two ownership groups: 98 mock Qdrant requests with populated points, versus 10,000 in the previous per-point implementation; an empty retry takes 66. Retention still means work grows with historical identifiers, so use the available document/strategy scope for targeted retries.

Invalid cached embeddings have a separate `invalid` inspection status. Open the Vector Inspector and choose **Repair invalid embedding**, then confirm the OpenAI request and displayed estimate. Repair updates the shared cache entry only after validating a successful replacement and confirming that the previous entry and source are unchanged. Failed requests preserve the previous bytes. Indexing never silently consumes or regenerates invalid cache entries.

Verified approved points remain searchable when another point requires repair. An all-excluded batch has zero eligible points and is not searchable. Failed remote operations retain intents and a retryable partial status; rerun reconciliation for the same selection. Concurrent application approval changes are blocked while a job is owned, and its approval/content snapshot is rechecked before remote mutations and publication. Unknown point IDs or ownership conflicts require review; reconciliation never broadly deletes a collection. Automatic approval synchronization remains disabled by default. A timed-out remote request may finish later, so rerun manual reconciliation after the service stabilizes; SQLite approval filtering remains authoritative throughout.

If SQLite cannot persist reconciliation completion, the job remains owned and is not reported successful. The running service retains its finalization recipe; after restoring database writability, retry reconciliation or cleanup to finish the stopped operation before starting another one. Active operations retain their locks. Process crashes use the existing interrupted-owner recovery on the next normal startup.

Regeneration prepares and validates the replacement before retiring the previous active batch. New chunks start Pending, old point cleanup retains durable retry markers, and shared cached embeddings remain available. Failed preparation preserves the previous batch. No embedding generation is automatic.

In Answer, the selected strategy, document scope, Top K and optional threshold restrict Qdrant results to current, approved and verified batches. The context builder assigns source references and treats document text as untrusted data. It checks the model input budget and verifies citation identifiers. With RAG disabled, the question is sent independently without retrieval. Similarity is not answer confidence, and a valid citation does not guarantee that a claim is supported by the cited passage.

### Lexical Search (Day 23)

Answer defaults to **Vector Search**. Choose **Lexical Search** for SQLite FTS5 retrieval without embeddings or Qdrant. Select the chunking strategy, approved documents and **Lexical Top K** (1–20). Similarity controls are hidden. Answer generation still uses the selected conversational provider and existing confirmation/credential controls; lexical retrieval itself makes no provider requests.

`kb_chunk_fts` is an external-content index over original chunk text exposed through `kb_lexical_content`. `kb_lexical_rows` maps stable integer index IDs to existing Chunk IDs; no second text copy is stored. Chunk insert/update/delete triggers maintain postings in the same transaction. Initialization and legacy backfill are transactional and idempotent. Approval changes require no posting rewrite: search joins current approval, active batch, strategy and document readiness. Pending, Excluded, retired and deleted chunks are never eligible. Regeneration rollback preserves old postings; new chunks remain Pending. Safe startup requires these schema objects but never creates them. Both startup paths share the complete lexical DDL contract: FTS5 external content, row-ID/tokenizer settings, mapping constraints, view and trigger bodies. Read-only startup rejects missing or incompatible definitions. Normal initialization atomically restores missing derived objects and backfills all chunks, and upgrades the recognized previous update triggers without changing mapping IDs. Unknown definitions are rejected for review; failed initialization rolls back schema and postings. Payload-only updates retain the existing mapping ID, including after rollback.

Queries accept up to 8,000 characters and 64 terms/phrases. Unquoted whitespace terms use OR; double-quoted phrases are required, combined with the OR term group using AND. FTS operators are treated literally, control characters become spaces, and SQL values are bound parameters. `unicode61` folds case and Latin accents; underscores, hyphens and dots separate tokens. Thus `get_user`, `ERR_CACHE-409`, `SKU-AB_42` and `v1.2.3` match adjacent token sequences, but punctuation variants may match too. English/Russian use the same tokenizer without stemming, transliteration, substring matching or morphological expansion. Quoted phrases require adjacent tokens within one chunk.

Results use SQLite `bm25()` ascending, with Chunk ID as the deterministic tie-breaker. Lower (usually negative) scores rank better; BM25 scores are never cosine similarities. Statistics use the stored-chunk corpus, including Pending/Excluded chunks, so approval filtering and document scope do not recompute corpus frequencies. Existing history snapshots retain mode, lexical rank and scores independently of active chunks. Lexical scores are excluded from cosine-similarity history statistics. History, Statistics and comparison details use the persisted retrieval mode, label BM25 with result rank, and leave lexical cosine similarity unavailable. Legacy RAG records without a mode retain vector presentation.

### Hybrid Search (Day 23)

Choose **Hybrid Search** to combine independent vector and lexical retrieval with
equal-weight Reciprocal Rank Fusion (`k = 60`). Configure **Vector Top K** (3),
**Lexical Top K** (3), **Final Top K** (5) and the optional vector threshold.
Each limit accepts 1–20, and mode switches preserve settings. SQLite eligibility
and guarded dispatch remain authoritative. Independent service failures produce
visible warnings; empty matches do not count as failures. Retrieved-chunk cards show actual Vector/BM25 provenance, original ranks and separate cosine, BM25 and RRF scores. Complete candidate diagnostics, including candidates outside Final Top K, remain in response/history snapshots; the large comparison table is removed from Q&A. See [Hybrid Search behavior and verification](../docs/hybrid-search.md).

### Q&A execution history

Open **Statistics → History** and expand a row for the complete question/answer,
sanitized failure or degradation details, recorded settings and usage. Three compact Metric/Value tables group Configuration, Token Usage and Performance & Retrieval. Historical candidate snapshots remain stored independently of active chunks; their redundant History table is removed. Request/Response JSON sections contain captured, redacted
provider bodies from actual dispatch, not reconstructions; legacy or undispatched
payloads remain unavailable. Both JSON viewers are collapsed by default, use safe light-themed syntax highlighting with logical line numbers, wrap long text and preserve complete sanitized JSON when copied. The current answer pipeline uses non-streaming JSON.
Reported usage and estimated costs are labeled separately. Snapshots survive
document deletion and regeneration.

**Clear History** requires confirmation and transactionally deletes only Q&A
history, including its embedded diagnostics. It preserves documents, chunks,
approvals, embedding caches, vector indexes, provider settings and external reports.
It does not cancel in-flight answers; their removed history rows are not recreated.

### Day 23 interface and evaluation

The Question gear opens compact model settings. Retrieval settings preserve each
mode's independent Top K values and optional vector threshold. Request statistics
reuse compact Metric/Value tables for Configuration, Token Usage, Retrieval and
Performance, omitting irrelevant stages and long document ID lists. Chunk cards
retain expandable text, actual retrieval badges, ranks, scores and context status.

The Embeddings and indexing card keeps the provider/model selectors, connection
plug and full-width Generate action. Non-billable model discovery verifies provider
access once per unchanged configuration, coalesces concurrent checks and ignores
stale responses. Chunking changes do not reverify provider access. Paid embedding
execution verification and explicit indexing confirmation remain prerequisites.
Maintenance endpoints and stored diagnostic metrics remain available in the backend.
Header document controls and strategy radio buttons reuse the existing upload,
approval and generation flows.

[Completed English/Russian evaluation reports](../docs/evaluations/README.md) preserve
actual outcomes, settings, usage, timings and estimated costs. English scored
79/80 correct; Russian scored 80/80. No paid evaluation was repeated for release.
Query Rewrite is intentionally deferred until future conversational RAG integration.

### 3D Explorer

Open **Labs → Week 5 → 3D Explorer** to inspect the existing Fixed Size and Structure-based vectors. The Explorer reads active, approved and verified batches, checks their SQLite manifests and Qdrant payloads, and projects compatible embeddings together with a seeded UMAP calculation in a browser worker. It does not regenerate embeddings or make paid API requests. The in-memory projection cache is refreshed when the active index changes; use **Refresh index** to reload it manually.

Purple points represent Fixed Size chunks and turquoise points represent Structure-based chunks. Use the document and strategy filters, grid and connection toggles, neighbor selector, spacing slider and camera controls to explore the projection. Hover or select a point to inspect it and its nearest visible neighbors; clicking also exposes its text, metadata and original vector values. Neighbor scores are cosine similarities calculated from the original embeddings. Projected coordinates and distances are exploratory and do not establish exact semantic distances or knowledge-graph relationships. The spacing control changes only their display.

For a small experiment, upload a synthetic text document, prepare and approve one batch for each strategy, review the estimated costs and confirm indexing. Ask the same question against each index using the same model and settings, then inspect the returned passages, citations and reported usage. Explicit approval is required for each paid indexing operation.

### Technology versions

The verified local installation uses Node.js 26.13.0, pnpm 12.18.0, React 19.3.1, Material UI 7.3.11, TypeScript 5.9.3, Vite 7.3.7, Vitest 3.2.7, LangChain Text Splitters 1.0.2, Qdrant JS client 1.20.0 and Qdrant 1.20.2. The 3D Explorer uses React Three Fiber 9.8.2, Three.js 0.184.0, React Three Drei 10.7.9 and UMAP.js 1.4.0. SQLite is provided by Node.js.

### Local Qdrant

Start an independent local Qdrant service before indexing. It provides the local API at `http://127.0.0.1:6333` and stores vectors in its named volume. Configure the local endpoint and API key in a private environment file excluded from Git. Development credentials must be replaced before remote deployment.

If the independent Compose project is unavailable, create an equivalent local service with Docker. Set `QDRANT_API_KEY` privately in your shell first. The value must be suitable for the local environment.

```sh
docker volume create challenge_qdrant_vectors
docker run -d --name challenge-qdrant --restart unless-stopped \
  -p 127.0.0.1:6333:6333 \
  -e QDRANT__SERVICE__API_KEY \
  -v challenge_qdrant_vectors:/qdrant/storage qdrant/qdrant:v1.20.2
```

Docker uses `QDRANT__SERVICE__API_KEY` for the container configuration. Set that variable to the same private value as `QDRANT_API_KEY` before running the command. The backend reads `QDRANT_URL` and `QDRANT_API_KEY`. Verify `http://127.0.0.1:6333/healthz` before use.

### Limitations

The current Statistics view provides existing comparisons and index summaries. The planned comprehensive dashboard remains incomplete. Add Only and Add & Generate Chunks are available. Add & Prepare for Search is not implemented. The model can cite a real but irrelevant passage, as observed when a different retailer's document was excluded. The completed [English and Russian comparative evaluations](../docs/evaluations/README.md) each contain 80 requests on a small synthetic corpus; these are not broad production-quality claims. Query Rewrite is intentionally deferred until future conversational RAG integration. Cross-encoder reranking and other ranking algorithms are not implemented. Global BM25 corpus statistics, unicode61 tokenization, conservative FTS schema validation and the accepted D23-QA-001 diagnostic issue remain limitations. The Explorer limits a display to 5,000 points and uses simple placement for fewer than three points. Its mobile layout and all camera, hover and selection interactions have not yet been fully verified in a browser.

## Browse and connect a server

1. Open **Plugins → MCP Servers → Browse**. Search the public MCP Registry and select **+** next to a result to open its connection settings. Browse shows entries with a concrete HTTPS endpoint for Streamable HTTP or SSE. Package-only entries and endpoints that require URL substitutions are omitted.
2. Review the name, endpoint, transport and authentication method. To enter an endpoint yourself, use **Add** on the MCP Servers tab. Choose **Connect**, or **Authorize** for OAuth and complete the browser consent flow. OAuth registration and callback requirements are described in the [authorization guide](../docs/mcp-oauth.md).
3. After discovery, open the server in the MCP Servers list to inspect its tools. Check the connection status if discovery fails. The list also offers a catalog refresh.

## Use the tools in chat

Open **Labs → Week 4**, choose a chat and use **Add Tools** to attach the connections it needs. The selection is saved per chat. Ask for the result you want and include the search target or other required inputs. The Manager offers compatible tools permitted for that chat to the model. It routes each selected tool to its connection, checks its arguments and authorization at dispatch, and validates results against the declared output schema when present.

Use the execution journal to distinguish completed calls, errors and skipped operations. An unsupported schema can exclude an individual tool. A step that needs a missing result can be skipped, and a write with an uncertain outcome is fenced against replay. Independent reads following a failure may require a review bound to the chat, request and arguments. See [reviewed reads](#reviewed-reads-after-a-week-4-chat-failure).

### Three-server demonstration

In the recorded Week 4 test, the Wetterdienst and Linear lookups ran sequentially and both returned data. The weather measurement was from **2011**. Miro created a board and a table. The chat did not verify the board link.

## Scheduler architecture

The application also includes the Day 18 Scheduler. It runs scheduled agent instructions on the backend and shares the Manager and MCP execution runtime with the chat labs.

```mermaid
flowchart LR
    UI["Frontend · React and MUI"] -->|configure and control| API["Backend · Node.js HTTP API"]
    API --> Tasks["Scheduled-task service"]
    Engine["Backend Scheduler"] -->|find due tasks| Tasks
    Tasks <-->|task definitions, grants and occurrences| DB[("Application SQLite")]
    Tasks -->|claim occurrence| Agent["Manager Agent"]
    Agent <-->|instructions, tool calls and final answer| LLM["Configured LLM provider"]
    Agent -->|resolve, validate and dispatch| MCP["MCP client and execution journal"]
    MCP <-->|discover and call tools| Weather["External Weather MCP server"]
    Weather <-->|current conditions| Provider["Open-Meteo API"]
    Weather <-->|save and query observations| WeatherDB[("Weather SQLite")]
    MCP -->|tool outcomes and attempts| DB
    Agent -->|persist occurrence response| DB
    DB -->|history and saved results| API
    API -->|poll for updates| UI
    UI --> Reports["Results & Reports · tables and charts"]
```

The backend timer finds due work and the task service claims each occurrence in SQLite. The Manager invokes the configured provider and feeds tool results back into its execution loop. React sends commands, polls for updates and renders persisted results. Rendering a chart makes no LLM call. See the [scheduler engine](../server/scheduler-engine.mjs), [task service](../server/scheduled-tasks.mjs) and [scheduled turn](../server/scheduled-turn.mjs).

## Run locally

Use Node.js 24.12 or newer with TypeScript stripping and built-in SQLite, and pnpm 10. From the repository root:

```sh
cd d21
pnpm install --frozen-lockfile
pnpm server
```

In a second terminal in the same directory, run `pnpm dev` and open [the application](http://127.0.0.1:5185). Vite forwards API requests to the loopback backend on port 3021. The backend creates `data/sessions.sqlite` on first start. Native credential storage uses macOS Keychain. An existing deployment with a custom Keychain service prefix can set `DAY18_KEYCHAIN_NAMESPACE` to that prefix.

### External data and safe verification startup

Runtime paths are resolved centrally in `server/runtime-config.mjs`:

| Variable | Behavior |
|---|---|
| `D21_DATA_DIR` | Absolute existing application-data directory. Defaults to this project's `data/`. Originals, logs, backups and MCP TLS files derive from it. |
| `D21_DATABASE_PATH` | Absolute existing SQLite file; defaults to `D21_DATA_DIR/sessions.sqlite`. An invalid explicit override fails without falling back or creating a database. |
| `QDRANT_URL` | Existing local endpoint setting; defaults to `http://127.0.0.1:6333`. Existing local-host restrictions remain enforced. |
| `QDRANT_API_KEY` | Existing private authentication setting, required only when connecting to Qdrant; never included in diagnostics. |

With no overrides, normal startup retains its existing initialization, migration,
recovery and background behavior. The programmatic factory still supports creating
temporary databases and `:memory:` for isolated tests. Its explicit database
argument takes precedence over the environment; an explicit data root overrides
the legacy factory behavior of storing originals beside that database.

For verification of an existing installation, use the explicit `--safe-startup`
option. Load a user-managed environment file with Node's `--env-file` option;
there is no need to copy it into the source checkout or print its contents:

```sh
D21_DATA_DIR=/absolute/path/existing-data \
D21_DATABASE_PATH=/absolute/path/existing-data/sessions.sqlite \
node --env-file=/absolute/path/private-environment-file \
  server/sessions.mjs --safe-startup
```

Safe startup requires existing directories and an existing database file. It opens
SQLite read-only and validates required D21/D22 tables, columns, triggers, views
and selected migration markers, then closes the connection before listening.
Missing schema objects cause a clear failure; nothing is initialized or migrated.
This is structural compatibility validation, not a full data-integrity audit.
Critical batch/index uniqueness and cleanup-scope indexes are checked for their
table, uniqueness, ordered columns, collation and required partial predicate.

Only `GET`/`HEAD /api/health` is enabled. It reports `mode: safe-verification`,
`applicationReady: false`, resolved nonsecret paths and Qdrant connectivity as
`not-checked`. All application routes and write methods return HTTP 503. No
application service constructors run: migrations, recovery writes, document queues,
vector maintenance, schedulers, MCP activity and provider requests remain disabled.
Startup logs go to stdout. `--port <port>` can override the default 3021 for
isolated verification; port 0 requests an ephemeral port.

SQLite's normal read-only WAL handling preserves visibility of committed WAL
records. It may create empty WAL/SHM coordination sidecars and update shared-memory
read marks; it does not write application records or checkpoint the database.
The reported readiness is a startup schema snapshot, not ongoing database or
Qdrant health. Stop the verification server before starting the full application.

The isolated startup suite is `node --test server/runtime-config.node-test.mjs`.

## Configure and run a task

1. In **Providers**, configure a tool-capable provider and model. In **Plugins → MCP Servers → Add**, register the target server using its deployment URL (for example, `https://weather.example.test/mcp`), transport and authentication settings. Enter secrets through the application's credential controls. The backend initializes the connection and discovers its tool schemas.
2. In **Scheduler → Create Scheduler**, enter instructions, select a provider and model, and choose a one-time or fixed-interval schedule, a local start time and an IANA timezone. Select any required MCP servers and explicitly authorize unattended execution. Grants cover the selected tools available at consent time. Newly discovered tools require renewed consent.
3. A new task starts **Pending**. **Start** enables scheduling. **Pause** suspends future admissions, **Continue** resumes the schedule, and **Stop** deactivates it. An admitted execution can finish. **Delete** archives the task and preserves execution history. Use the history icon above the task list to inspect deleted tasks.
4. Keep the backend running. It restores enabled schedules on startup, coalesces missed intervals and prevents overlapping executions of the same task. The backend checks permissions at dispatch, journals each attempt and flags uncertain external writes for review before they can be repeated.

MCP supports Streamable HTTP and legacy HTTP with SSE. For a private HTTPS issuer, verify the public certificate independently and place it under `data/mcp-tls/<connection-uuid>/<hostname>_<port>.pem` on the backend. TLS hostname and IP checks remain enabled. Authorized typed resource links can also produce background notifications. See [resource watches](../docs/mcp-resource-watches.md).

MCP connections can use OAuth 2.0 for browser consent and unattended access. See [MCP authorization](../docs/mcp-oauth.md) for registration, callback and reconnect details.

## Weather collection and reporting

Configure two tasks against a separately deployed Weather MCP server. The **collector** calls `get_weather` for the configured location, then passes the returned observation to `save_weather`. The Weather server retrieves current conditions from Open-Meteo and owns the observation database. Repeated collection can return an existing observation when the provider timestamp has not advanced.

The **reporter** calls `read_weather_history` for a bounded period and pages through the results. Ask it for the observation count, temperature range and mean, mean humidity, mean and maximum wind speed, units, conditions and reporting period. Report empty periods or missing measurements explicitly. For trends, request a table and separate charts for measurements with different units. The [example task definitions](../examples/weather-tasks.mjs) show how to configure both jobs against an existing catalog.

**Execution History** lists the short execution ID, local start and completion times, duration and status. Select the ID for inline MCP attempts, arguments, results and errors. **Results & Reports** renders the saved agent output as text, Markdown, JSON, tables or line, bar and pie charts. Observation tables display local time and measurement units. The application database retains the original response and scheduled timestamp.

## Verification

```sh
pnpm test
node --test server/*-integration.mjs server/*.node-test.mjs
pnpm typecheck
pnpm build
```

The regression suites use isolated databases and controlled providers and MCP servers. They cover autonomous scheduling, restart recovery, authorization, history, weather collection and report rendering. Scheduler lifecycle and execution events are written to `data/logs/scheduler.ndjson`.

## Reviewed reads after a Week 4 chat failure

An operator can attest that a particular read uses arguments supplied or implied by the user's request and can proceed independently of failed operations on other connections. In an existing read-only action contract, set `independentInputs` to `{ "requestBinding": "<digest>" }`. Generate the digest with `reviewedReadBinding(sessionId, question, args)` from [the MCP execution policy](../server/mcp-execution-policy.mjs) after verifying the original user message, the complete arguments including filters, and the absence of a dependency. The review also pins the connection, tool, catalog revision, definition and argument schema. The digest alone grants no access.

The binding applies to that exact message and argument tuple in that chat. Every unresolved failure must have a known, different connection. Explicit prerequisites still apply. The executor rechecks authorization and the review before dispatch and validates the returned result.

A pinned read-only action contract can also declare `correctableFields`, for example `["resolutions"]`, when changing those arguments can repair the same lookup. After an explicit tool failure, Week 4 can accept a corrected proposal under that same review. The journal retains the failed attempt and links the successful correction. A dependent call must use a successful prerequisite. Remote read-only hints and error text do not establish that a dispatched operation had no effects.

Week 4 chat refreshes authorized, attached catalogs that have expired solely because their last discovery was more than 24 hours ago. Only unchanged tools from those catalogs can be offered during that turn. A failed discovery keeps that connection unavailable while other connections can proceed.

### Follow-up work

- Give canceled Streamable HTTP sessions a bounded opportunity to terminate the remote session after the in-flight request is aborted.
- Separate declared JSON Schema dialect validation from provider adaptation, including legacy nullable handling and bounded local references.

## Day 24 — Verified citations and optional Query Analysis

Structured RAG answers include source references and exact quotations. Backend
[quotation validation](../docs/day24/citations.md) checks literal matches against the
actual supplied context and returns insufficient evidence when no cited quotation
is verified. Clickable citations open source chunks with quotation highlighting;
literal verification does not establish semantic correctness.

Optional [Query Analysis](../docs/day24/query-analysis.md) prepares separate semantic
and lexical retrieval inputs while answer generation retains the original question.
It remains disabled by default. History Execution Details preserves captured JSON,
historical chunks, analysis diagnostics, and separate usage and cost accounting.
Chunking comparisons use outlined metric cards and separate structural/context
warning donut charts.

The completed owner-reviewed comparison used 10 answerable questions and 5 traps
per configuration, preserving all 30 experimental History records:

| Metric | Analysis OFF | Analysis ON |
|---|---:|---:|
| Correct answers | 10/10 | 9/10 |
| Correct abstentions | 5/5 | 5/5 |
| Hallucinations | 0 | 0 |
| Unverified quotations | 0% | 0% |
| Retrieval precision | 25.0% | 33.3% |
| Average latency | 3.05 s | 4.79 s |
| Average estimated cost | $0.003082 | $0.002875 |

These small-corpus results do not establish general quality; Query Analysis improved
retrieval precision here but increased latency and missed one answer. No paid
evaluation was repeated for release. The development [evaluation fixture](../docs/day24/evaluation.json)
is retained separately and is not a captured experiment result.

## Day 25 development

Week 5 **Chat** integrates the existing persistent Week 4 chat, MCP tools and Week 3
memory with optional conversational RAG. Context-dependent questions are restored
separately from optional Query Analysis. Each response retains its source quotations
and execution diagnostics. RAG and Query Analysis default to OFF. See the
[execution flow and limitations](../docs/day25/conversational-rag.md) and
[prepared conversational scenarios](../docs/day25/conversations.json). No comparative
evaluation or paid development requests have been executed.
