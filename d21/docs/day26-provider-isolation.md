# Day 26 — Stage 1: Explicit LLM selection

Stage 1 established routing and selection isolation for OpenAI and OpenCode Console.
Stage 2 added the independent native Ollama provider under the same guarantees;
see [native Ollama](day26-native-ollama.md).

## Selection invariant

Every LLM operation uses its authorized provider/model pair. Availability, price,
provider errors and changed UI settings cannot authorize another pair. An
unsupported operation fails explicitly; it does not trigger model substitution.

- The conversational adapter snapshots its configuration on creation. Answers,
  tool continuations, summaries, memory extraction and response repairs share it.
- RAG analysis and contextual reconstruction validate only the selected model's
  structured-output capability and context/output budget. Price ranking is removed.
- Durable retries retain the original provider/body. Existing receipt accounting,
  dispatch guards and disclosure filtering are unchanged.
- Session restoration prefers the last answer request over auxiliary meters and
  preserves unavailable historical provider/model IDs. Existing records with only
  auxiliary metadata retain that recorded pair; no historical choice is invented.
  New sessions retain the existing configured default until the user selects otherwise.
- Switching provider in Chat, Q&A or Scheduler does not select the first catalog
  model. Chat can restore a previously explicit choice for that provider.
- Profile-instruction detection resolves the unique answer pair from the completed
  turn's persisted meters, after the coordinator validates the session, turn and
  one-use token. Missing/conflicting selection or unsupported capabilities prevent
  detection. The answer and existing habits remain intact. The legacy detector
  startup configuration remains an enablement control, not a routing override.
- The independent Worker evaluator requires both `DAY18_WORKER_VALIDATOR_PROVIDER`
  and `DAY18_WORKER_VALIDATOR_MODEL`; it no longer inherits detector settings.
  Its admitted configuration is copied before asynchronous work.
- Console connection verification requires an explicit eligible paid model and
  uses its existing protocol mapping. Unknown/free models cannot prove saved-key
  authentication. Automatic startup checks do not generate Console completions.
  After reload, explicitly verify the selected Console model in Connections.
  OpenAI retains its authenticated, non-generation model-list verification.

## Execution-path audit

| Path | Selection ownership |
| --- | --- |
| Interactive chat, Task Memory, summaries, semantic review and repair | One admitted conversational adapter; no alternate provider factory |
| RAG answer, Query Analysis, reconstruction | User-selected pair; capability/budget validation before dispatch |
| Profile-instruction extraction | Validated completed turn's answer metadata |
| Durable retries and scheduled executions | Original request or explicitly saved task pair |
| Independent Worker evaluation | Explicit server-owned Worker configuration |
| Expert generation and comparison/evaluation engine | Explicit configuration; run snapshots are immutable. An expressly configured same-provider default can fill an unset expert model before the run is admitted; an explicit model is never replaced. Evaluators retain their independently explicit configuration. |
| Provider verification | OpenAI authenticated model listing; Console explicitly selected eligible model |

## External dependencies and limitations

Vector/hybrid RAG and document indexing still use the separately configured OpenAI
embedding service (`server/knowledge-embeddings.mjs`, composed in `server/sessions.mjs`).
Selecting an LLM provider does not change this dependency or make RAG fully offline.
Public Console model-catalog discovery is metadata traffic, not a generation request.

No new dependency, LLM stage, database migration or memory/RAG architecture is added.
Provider aliases reported in responses remain metadata and do not change selection.
Model capabilities and semantic quality still depend on the provider; preserving
selection is not a guarantee of correct answers. Existing Console credential expiry
is not repaired or worked around. Development verification uses mocked providers,
not paid requests or live semantic evaluation.
