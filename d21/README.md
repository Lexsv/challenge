# LLM & RAG Laboratory — Days 21–30

An educational application for comparing retrieval strategies and building cited,
multi-turn conversations over a local document collection, with local-model evaluation
and durable experiment reports. Days 21–30 share this `d21/` project, with
conversation memory, MCP tools, and a scheduler.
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
| 26 | Native Ollama integration, explicit provider/model isolation, capability-based discovery, Thinking controls and native metrics; durable Week 1 experiments, comparison reports and execution diagnostics. |
| 27 | Centralized AI Configuration for seven system components, per-component model controls, local Ollama embeddings, and runtime validation of embedding dimensions and Qdrant compatibility. |
| 28 | Unified SSE streaming, isolated conversation activity and cancellation, live Markdown, and comparative OpenAI and Ollama evaluation. |
| 29 | Local LLM optimization benchmark comparing eight configurations over ten control questions. |
| 30 | Provider-independent model routing, deterministic answer validation, conservative batch budgets and persisted attempt diagnostics in Playground. |

In **Labs → Chat**, use **Q&A** to select the shared retrieval configuration.
**Conversations** uses that configuration with session-specific RAG, Query Analysis and
document selection. RAG and Query Analysis are off by default in new conversations.
Existing preferences are preserved. Each answer's **Execution
details** button opens its saved diagnostics and cited chunks. Session Stats keeps
provider totals and the Session Summary without duplicate answer previews.

## Day 26: local models and durable experiments

In **Providers**, installed Ollama models are discovered through native `/api/tags`
and `/api/show`. Conversational and Embedding classifications come from capabilities;
embedding-only models cannot be used for chat. Catalogs are cached per endpoint
in the browser, refreshed at startup and on demand. Cached availability is
visibly unverified.

Select provider and model explicitly. Native `/api/chat` receives conversation
history and supported settings: Thinking on/off, temperature, Top P, Top K, context
length, output limit and seed. Unsupported capabilities produce errors, not silent
model substitutions. Auxiliary operations retain the authorized selection.

**Labs → Playground** automatically restores a durable SQLite workspace and saves
configuration, individual receipts and results incrementally. Historical execution
snapshots preserve questions, expert settings and evaluation data after edits.
Saved results support filters, pagination, confirmed deletion, comparison reports
and PDF export. Other workspaces' historical results remain available read-only.

Result Details includes the original question, formatted answer, returned reasoning,
settings, tokens, performance, retry attempts and bounded Request/Response inspectors.
Captured credentials are redacted; missing historical payloads are never reconstructed.
Retry progress is visible for the exact participant. Timeout, Output Limit Reached
and Suspected Hallucination are distinct diagnostics, independent of answer correctness.
Incomplete answers remain unevaluated.

Native usage and durations supply generation/prompt-processing speed, model loading,
generation and total duration. Missing telemetry and local inference cost display
**N/A**. Generation speed uses generation duration, not wall-clock request duration.

## Day 27 — AI Configuration and local embeddings

Open **AI Configuration** to assign provider and model pairs for **Manager Chat**,
**Profile Instruction Detector**, **Knowledge Base Q&A**, **Embeddings**,
**Architect**, **Evaluator**, and the Worker's **AI Validator**. Each component's
inspector has **Apply** and **Restore Default** controls for that assignment.
**Restore All System Defaults** resets all seven assignments. The app validates
provider capabilities for each component and preserves individual agent settings
and historical execution records.

Ollama can generate text and embeddings locally. The **Embeddings** assignment
is shared by Knowledge Base indexing and vector retrieval. A native embedding
probe verifies the effective output dimensions at runtime, and the backend caches
the result by installed model digest for the lifetime of the process. Qdrant
collections are checked against the recorded provider, model and vector dimensions.
Existing indexes are preserved and any reindexing requires explicit confirmation.
Provider failures do not trigger silent cloud fallback.

Local end-to-end verification used the running application, Ollama and Qdrant
with zero paid AI usage. The release passed owner acceptance.

## Day 28 — Unified streaming and LLM evaluation

Open **Reports → Day 28** to view the benchmark inside the application. OpenAI Responses SSE and Ollama native
NDJSON feed the same application event stream. OpenCode uses the shared stream
contract through its existing adapter. Buffered clients continue to receive JSON.

Conversations isolate previews, progress, and saved messages by session and turn.
The Sessions list shows active conversations, and the composer stops only the
selected turn. Eligible responses render Markdown as text arrives and retain
the same layout on completion. Protected and citation-backed answers pass the
existing checks before their text is published. Token accounting preserves
reported cumulative usage, including partial receipts, and leaves unreported
counts unknown.

The comparative benchmark records task quality, time to first visible text,
total duration, and usage for the tested local and cloud models. The independent
SSE code review approved the corrections. Final regression recorded **3,010
distinct tests passed**, including the two Qdrant cases verified separately.

**Owner acceptance** is **ACCEPTED WITH KNOWN LIMITATIONS**. The independent
final QA verdict remains **BLOCKED** because the requested live matrix was
incomplete. In particular, the requested 16B local model and live MCP invocation
were unavailable. Ollama may generate sequentially, private memory preparation
can delay visible text, and provisional events have no durable replay after reload.

- [Static benchmark dashboard (December 9, 2026)](docs/day28/day28-llm-benchmark.html)
- [LLM benchmark report](docs/day28/llm-benchmark-report.md)
- [Final QA report](docs/day28/final-qa-report.md)
- [Demonstration guide](docs/day28/demo-scenario.md)
- [Final independent Code Review](docs/day28/sse-independent-final-review.md)

## Day 30 — Model Routing & Budget Optimization

Playground supports provider-independent model selection for question batches. The existing Experiment Engine freezes the batch configuration and gives the router a question, its validation contract, the allowed candidates and a shared budget. The router checks eligibility before dispatch. The existing provider adapter executes the request, the validator checks the response, and accounting reconciles the attempt before the next decision.

| Execution mode | How a model is selected |
|---|---|
| Manual | Run the selected experts with their saved parameters and existing evaluation settings. Existing workspaces default to Manual. |
| Hybrid | Try the configured primary, then consider the fallback after an invalid, incorrect or incomplete answer, a recoverable failure, or insufficient budget for the primary. Either model can be local or cloud. |
| Budget | Choose the cheapest eligible candidate by estimated input and maximum output cost. Candidate order breaks equal-price ties. Skip candidates that exceed remaining limits. |

Automatic attempts run sequentially. Each candidate receives the original question without the expected answer or the preceding model’s output. The deterministic validator compares a complete integer or ordered integer array against the expected answer. A correct, complete answer can pass at the token limit. Cancellation, safety refusals, policy denials and ambiguous failures stop routing.

Each explicitly launched batch shares one allowance across questions and attempts. Monetary comparisons use **integer nanodollars** (one billionth of a US dollar). Charges round up and caps round down. Capped runs exclude candidates with unknown cloud pricing and retain conservative exposure after uncertain failures. A **dispatch** is an actual model request. A **skip** happens before dispatch and consumes no inference attempt.

### Running and inspecting a routed experiment

1. In **Providers → Settings**, verify the providers and discover their models. In **Providers → Strategies**, configure Hybrid’s primary and fallback, or Budget’s candidates and required USD cap. Set model parameters, output limits, timeout and maximum attempts.
2. In **Labs → Playground → Tasks**, enter each question, its expected answer and its **Answer format**. Select the tasks, choose **Manual**, **Hybrid** or **Budget** under **Run Mode**, and select **Run Experiment**.
3. In **Results**, open **Routing details** to inspect the candidate decisions, actual provider and model, effective parameters, response, validation, tokens, elapsed time and cost provenance. SQLite checkpoints preserve immutable configuration snapshots and per-attempt attribution. Reloading restores saved history without resubmitting inference.

### Accepted live demonstration

Scenarios A and E use the same three questions: arithmetic, production time and a Python integer-array expression. B–D exercise individual Hybrid paths. F and G deliberately test budget protection. Their denominators include the scheduled question even when no candidate was dispatched.

| Scenario | Mode | Dispatches | Correct | Duration | Outcome |
|---|---|---:|---:|---:|---|
| A | Manual | 3 | 1/3 | 23.055 s | Local Qwen baseline |
| B | Hybrid | 2 | 1/1 | 3.921 s | Qwen failed format validation; Luna returned the expected integer |
| C | Hybrid | 1 | 0/1 | 0.514 s | Qwen returned an incomplete array; Luna was skipped with `credential-unavailable` |
| D | Hybrid | 1 | 1/1 | 1.945 s | Luna succeeded on the first attempt; Terra was never dispatched |
| E | Budget | 3 | 3/3 | 5.269 s | Luna had the lowest eligible quote for each question |
| F | Hybrid | 1 | 0/1 | 1.084 s | The zero-dollar cap excluded Terra; Qwen failed validation |
| G | Budget | 0 | 0/1 | 0.052 s | The zero-dollar cap excluded both candidates before dispatch |

**Seven scenarios produced 11 persisted question records and 11 new inference requests.** The original interrupted local attempt brings the cumulative count to 12. Its usage, latency and correctness are unknown. Receipts for the new attempts recorded 871 input and 217 output tokens, **1,088 total**. Applying catalog prices to those receipts gives **USD 0.0001464** in estimated external cost. The dispatch guard reserved **USD 0.0057536** in aggregate before execution. Restoration generated **zero additional inference requests**.

**Limitations.** The cause of C’s unavailable credential remains unresolved. Live cloud-to-cloud fallback was unobserved because Luna succeeded in D. Terra was configured but never dispatched. The small sample and differing configurations limit model-quality comparisons. Local hardware and electricity costs were unmeasured, and provider-reported monetary charges were unavailable. Conservative admission estimates cannot guarantee a provider invoice ceiling. Two opt-in Qdrant tests remain unverified.

Open **Reports → Day 30** for the architecture diagrams, comparative charts, routing decisions and independent QA findings. [Complete standalone HTML report](docs/day30/model-routing.html)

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
LLM providers are **OpenAI**, **OpenCode Console** and **Ollama**. Week 1 uses a
separate experiment domain in the same SQLite database; it does not store runs
as Chat sessions. Native provider adapters share the existing execution contracts.

## Technology stack

TypeScript, React 19, Material UI 7, Vite 7, Node.js with built-in SQLite,
Qdrant, LangChain Text Splitters, Vitest and Node's test runner. The 3D Explorer
uses Three.js, React Three Fiber and UMAP. Exact dependency versions are recorded
in [package.json](package.json) and [pnpm-lock.yaml](pnpm-lock.yaml).

## Installation and configuration

Prerequisites: Node.js **24.12+**, pnpm compatible with the checked-in lockfile,
and macOS Keychain for the default native credential store. Text-based PDF ingestion additionally requires
MuPDF's `mutool` on the backend PATH. Vector indexing/search requires a local
Qdrant service; lexical retrieval does not require embeddings or Qdrant.

```sh
cd d21
pnpm install --frozen-lockfile
```

Configure cloud-provider credentials through **Providers**; never commit them.
Ollama requires no API key. Set its backend endpoint before startup:

```sh
OLLAMA_BASE_URL=http://localhost:11434 pnpm server
```

Install models separately using Ollama; the application never downloads models or
falls back to cloud inference. For Qdrant, supply `QDRANT_URL` (default `http://127.0.0.1:6333`) and `QDRANT_API_KEY`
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

From the repository root, create the private Qdrant environment file from its
placeholder template, then start the empty local Qdrant service:

```sh
cp infrastructure/qdrant/.env.example infrastructure/qdrant/.env
chmod 600 infrastructure/qdrant/.env
docker compose -f infrastructure/qdrant/compose.yaml up -d --wait
```

Set a private random value for `QDRANT_API_KEY` in that ignored `.env` file.
The local service binds only to loopback and stores vectors in the
`challenge_main_release_vectors` Docker volume.

From `d21/`, start the backend:

```sh
pnpm server
```

In a second terminal:

```sh
pnpm dev
```

Default frontend: **http://127.0.0.1:5185**. Backend: **127.0.0.1:3021**.
Vite proxies API requests to that backend. `pnpm server` loads
`../infrastructure/qdrant/.env` when present. Keep API keys in that ignored
file or the process environment. The Qdrant volume and SQLite database start
empty and are independent of other project directories.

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

### Recorded Day 26 local-model evaluation

The original frozen run used **50 cases: ten questions across five supported Qwen3
configurations**, executed sequentially. The rubric assessed answer quality separately
from completion reliability; token usage and native timing were recorded when returned.

| Model | Thinking | Original executions | Completed | Scored correct |
| --- | --- | ---: | ---: | ---: |
| Qwen3 4B | On | 10 | 4 | 4 |
| Qwen3 8B | Off | 10 | 10 | 7 |
| Qwen3 8B | On | 10 | 8 | 7 |
| Qwen3 14B | Off | 10 | 10 | 9 |
| Qwen3 14B | On | 10 | 4 | 4 |

Overall: **36 completed, six incomplete, eight failed without a receipt; 31 scored
correct out of 50 attempted** (31/36 completed). These are original benchmark counts;
subsequent manual retries are separate attempts and do not replace this baseline.
No benchmark was rerun for publication. See [evaluation scope and limitations](docs/day26-evaluation.md).

## Known limitations

- Ollama generation is non-streaming under the existing contracts. Capability metadata
  does not guarantee correct reasoning, tool use or memory extraction. Missing native
  timing cannot be recovered; tokenizer estimates may differ from provider counts.
- Experiments execute in the browser. Interrupted requests do not restart automatically;
  a receipt lost before its durable checkpoint cannot be recovered. Use one active
  execution tab. Private captures can contain user content even after credential redaction.
- Task Memory can reject valid complex EN/RU declarations or retain stale values
  after rejected updates. Recall cannot recover information never committed.
  See [accepted Task Memory technical debt](docs/day25/task-memory-technical-debt.md).
- Contextual reconstruction can broaden a question, select the wrong antecedent
  or request unnecessary clarification, particularly in Russian topic chains.
- Literal quotation verification checks source text, not semantic entailment.
  Correct-looking answers can be withheld when the model supplies no valid quote.
- OpenCode Console live verification was blocked by an expired operator token.
  Authentication failures require operator action; there is no provider fallback.
- Existing dependency advisories remain documented in the
  [security follow-up](docs/day25/dependency-advisories.md); no dependency upgrade
  or production-security certification is implied.
- Browser-local RAG preferences are not synchronized across devices. BM25 has no
  stemming; 3D projections are exploratory. Cross-encoder reranking and context
  expansion are outside this MVP.

## Detailed documentation

- [Native Ollama and discovery](docs/day26-native-ollama.md),
  [provider isolation](docs/day26-provider-isolation.md),
  [experiment persistence and REST contracts](docs/day26-experiment-persistence.md).
- [Day 26 evaluation](docs/day26-evaluation.md) and [publication privacy note](docs/day26-release-privacy.md).

- [Technical reference archive](docs/technical-reference.md): preserved implementation
  details, architecture diagrams, operational procedures and earlier measurements.
- [Hybrid retrieval](docs/hybrid-search.md), [citations](docs/day24/citations.md)
  and [Query Analysis](docs/day24/query-analysis.md).
- [Conversational RAG flow](docs/day25/conversational-rag.md) and
  [reproducible evaluation package](docs/day25/evaluation/README.md).
- [MCP authorization](docs/mcp-oauth.md) and [resource watches](docs/mcp-resource-watches.md).
