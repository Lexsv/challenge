# Day 26 Stage 2 — Native Ollama

Ollama is an independent provider alongside OpenAI and OpenCode Console. Provider authorization remains in `src/active-providers.json`; only providers with `requiresApiKey` participate in credential storage. Ollama never reads an API key.

## Configuration and execution

Set `OLLAMA_BASE_URL` in the backend process environment, then restart that backend. The default is `http://127.0.0.1:11434`. Use a trusted, reachable local Ollama installation.

```sh
OLLAMA_BASE_URL=http://localhost:11434 pnpm server
```

From `d21/`, start the backend with the environment setting above and run `pnpm dev` in another terminal. The ordinary development defaults are frontend port 5185 and backend port 3021. Preserve existing `D21_DATA_DIR` / `D21_DATABASE_PATH` settings when configuring Ollama; changing the provider endpoint does not require moving the database.

In Providers → Ollama, refresh installed models. Select Ollama and a model explicitly in the agent-generation dialog, the expert editor, chat settings, or evaluator settings. A provider switch clears the model selection. Missing/restored unavailable selections require explicit user action; no alternative is chosen.

Browser requests go through the existing Vite/backend proxy:

- `GET /api/providers/ollama/models` → native `GET /api/tags` plus `POST /api/show` for each model.
- `POST /api/providers/ollama/request` → metadata validation through `/api/show`, then native `POST /api/chat` with `stream:false`.
- Only installed local completion models are accepted. Remote/cloud metadata is rejected. No pull/download or cloud-fallback endpoint exists.
- The Base URL is backend-owned, not an arbitrary browser-supplied destination. Local UI/origin checks protect the proxy. Configure a trusted Ollama server; HTTP is intended for a trusted local/private network.

The single-request adapter implements the existing `Adapter` contract. The conversation adapter uses native message history and native tool arguments/results, reusing the existing tool-name mapping and deterministic authorization. RAG analysis, summary, memory extraction/repair and instruction detection retain their authorized provider/model and use native JSON-schema format where needed. No LLM request stage was added. The worker evaluator retains its separately explicit provider/model configuration.

## Parameters

| Control | Native field | Behavior |
|---|---|---|
| Thinking | `think` | Boolean values advertised by `/api/show`; hidden for models without boolean thinking support. An always-thinking model cannot be configured with `false`. |
| Temperature | `options.temperature` | 0–2; blank uses model default. |
| Top P | `options.top_p` | 0–1; blank uses model default. |
| Top K | `options.top_k` | Nonnegative integer; blank uses model default. |
| Context length | `options.num_ctx` | Bounded by model metadata; application default is the lesser of 32,768 and the advertised maximum. |
| Maximum output tokens | `options.num_predict` | Positive, below context length; application safety ceiling is the lesser of 16,384 and advertised context minus 1,024. Includes thinking tokens. |
| Seed | `options.seed` | Nonnegative 32-bit signed integer; blank uses model default. |

Native controls use the existing Settings/ApiParameter contract in Week 1. Reasoning-effort levels are not emulated. Unsupported settings and tool capabilities fail explicitly. Sampling controls are standard Ollama options; the API does not provide model-specific ranges for every option.

## Metrics and persistence

`prompt_eval_count` and `eval_count` map to input/output tokens. Native nanosecond durations become milliseconds: total, model loading, prompt processing and generation. Tokens per second is output count divided by generation duration, when available and nonzero. Week 1 reuses the comparison table and result detail rows. Conversation meters persist optional numeric timing metadata through the existing history contract; no migration is needed.

Local inference cost remains **unknown**, not fabricated as zero. Missing usage/timing stays unknown. Reported error usage is retained without raw error content. Existing diagnostic disclosure filtering remains authoritative.

## Verification and limits

Development verification uses mocked providers and disposable HTTP/storage fixtures, plus one synthetic live native conversation on the explicitly selected `qwen2.5:3b`. Six installed models were discovered. The live conversation returned the correct history-based code word, 49 input tokens and 3 output tokens.

This does not establish model quality, reliable tool use or Task Memory semantic accuracy. Tool-capable metadata is necessary but not a guarantee of successful tool execution. Existing local token estimates may be approximate for Ollama tokenizers. Generation is non-streaming under the existing request contracts and has a 120-second transport timeout. Native parameters are exposed in Week 1; other conversational workflows use bounded native defaults. Cloud providers were regression-tested with mocks; no paid verification was performed.

Embeddings remain independently configured and may still depend on the existing external embedding service. Ollama selection does not change or localize embedding requests.

The owner accepted the Day 26 functionality after development and manual verification. Local review logs and raw evaluation evidence are intentionally excluded from publication; see the [application overview](../README.md) for the release scope and limitations.

## Model discovery correction

Connections displays the installed catalog, not the conversational selector. Native `/api/show` capabilities classify `completion` as **Conversational** and `embedding` as **Embedding**; a model may have both types. Names are not used to infer capabilities. Models without either recognized capability remain visible as unavailable. Missing context or remote/cloud metadata never authorizes generation.

Conversational agent, evaluator and RAG selectors retain only eligible local completion models. Both the adapter and backend reject embedding-only chat requests, and Connections disables their conversational configuration action. There is no Ollama embedding execution endpoint in Stage 2; the embeddings subsystem remains unchanged for Stage 3.

The correction's live comparison found seven `/api/tags` entries versus six previously visible models. The missing installed model declared `embedding` and `vision`, not `completion`. The discovery regression is covered by the native provider and catalog tests.


## Model catalog lifecycle

OpenAI, OpenCode Console and Ollama use one catalog lifecycle. Public model metadata and the last successful refresh time are stored together in browser local storage, scoped by provider and endpoint. Existing Console caches remain readable. This cache survives application/backend restarts in the same browser profile and origin; it is not a credential store or an authorization source.

On application-page startup, cached models are available immediately. Each configured provider gets one background discovery; Ollama participates without a key. OpenAI reuses the models obtained by the existing saved-key startup check; if that check fails, cached models remain unverified and retry is manual. Console discovery reads its public catalog without an inference-based credential probe. Navigation does not trigger discovery, and there is no polling. Manual Refresh remains available and joins an already-running discovery for that provider.

Connections distinguishes discovered, cached and bundled entries and shows catalog connection status plus the last successful refresh timestamp. Cached/bundled entries do not prove current availability or account authorization. Discovery failures retain the previous catalog; failed storage writes do not publish a partial replacement. Provider/model selections never change automatically.

The protected local `GET /api/providers/ollama/config` route returns only the validated backend Base URL, without contacting Ollama. Startup and manual discovery resolve this identity before refreshing models. A changed Base URL selects a separate cache; a failed refresh of the new server cannot expose the old server's catalog as current. If the application backend itself is offline, cached metadata stays visibly unverified until its configuration can be checked.

Refresh uses discovery endpoints only: no chat, embedding, model pull, or fallback requests. Browser profiles/tabs have independent startup lifecycles; concurrent refreshes within an application instance are deduplicated. Clearing browser storage removes cached catalogs. Embedding execution remains outside Stage 2.
