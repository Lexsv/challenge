# Day 25 conversational RAG

Week 5 Chat reuses the Week 4 session UI, durable Manager/tool execution, provider
selection, session statistics and Week 3 summary/topic/task memory. RAG starts ON for newly created chats; saved choices and older-session defaults are preserved. Query
Analysis starts OFF. Q&A owns the shared Week 5 retrieval settings through the persisted retrieval store.
Chat reads the same effective configuration, frozen in each submitted command.
Enable RAG, Query Analysis and document scope remain session-specific; the Chat
gear menu contains no retrieval configuration controls.
No database migration or new table is required. Existing chat JSON message events
hold immutable per-assistant execution snapshots. Opening them makes no retrieval
or provider request.

The backend runs the existing memory preparation before the answer-request hook.
Simple greetings and explicit memory updates/recalls skip knowledge retrieval.
Other requests, including statements without question marks, retrieve evidence.
Self-contained questions stay unchanged. A contextual follow-up invokes one
structured reconstruction request using the Manager's selected conversation/task
memory. Missing antecedent context requests clarification. Reconstruction uses the
same provider and compatible lightweight-model selection as Query Analysis, but is
a separate operation with its own diagnostics. Literal constraints are checked;
semantic antecedent quality still requires empirical evaluation.

Optional Query Analysis then produces independent semantic/vector and keyword/BM25
inputs. Existing Vector, FTS5/BM25 and Hybrid/RRF services retain ranking, thresholds,
scopes, degradation warnings and SQLite approval checks. No source embedding or
index generation is automatic. Final chat requests keep native tools and original
user messages, add untrusted source context, check the complete model budget, and
use the existing SQLite dispatch lock at actual transport invocation. Native tool
calls continue through the durable Week 4 journal. Final knowledge responses use
Day 24 quotation validation and honest insufficient-evidence handling.

Citations belong to each assistant message, show trusted source/quotation tooltips,
and open immutable chunks in the existing Execution Details dialog. The main conversation links each response to its execution details; Session
Stats contains aggregate statistics without duplicate response previews. Details include selected memory,
original/standalone questions, reconstruction exchange, Query Analysis, final
provider exchange, retrieval candidates and usage. Actual historical vector
coordinates are unavailable because the existing retrieval snapshot does not store
them; the current-index 3D Explorer remains unchanged. Missing data is unavailable.

Two prepared 12-message scenarios with five context-dependent questions each are
in [conversations.json](conversations.json). The versioned [evaluation package](evaluation/README.md) includes synthetic sources,
stable evidence/chunk mappings, offline retrieval comparisons and explicit scoring.
Oracle reconstruction results do not establish production model quality. All development requests use synthetic fixtures and mocked providers.
No automatic paid retry, semantic verification agent, Neighbor Chunk Retrieval or
Context Expansion is added. Routing and contextual-dependency detection are MVP
heuristics; unusual elliptical expressions and multilingual antecedents need QA.

Diagnostic publication and durable failure storage use the same session-rule
disclosure boundary as loaded RAG history. Unreviewed semantic content is withheld;
withholding retains a structured result and allowlisted numeric accounting.
Answer metering is shared by retrieved and bypassed completions; skipped embedding
is zero cost, while missing provider pricing remains unknown.
