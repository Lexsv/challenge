# AI Engineering Challenge

Training days use project directories at the repository root. Days 21–29 share the existing `d21/` project.

| Day | Description | Source code | Git tag | GitHub Release |
| --- | --- | --- | --- | --- |
| 1 | API Explorer | [Day 1 source](d1/) | — | — |
| 2 | API Explorer — open `d2/index.html` locally | [Day 2 source](d2/) | — | — |
| 3 | Expert Lab — generate expert teams and compare their responses | [Day 3 source](d3/) | [`day-3`](https://github.com/Lexsv/challenge/tree/day-3/w1/d3) | — |
| 4 | Temperature Experiments and UI Improvements | [Day 4 source](d4/) | [`day-4`](https://github.com/Lexsv/challenge/tree/day-4/w1/d3) | [Day 4 release](https://github.com/Lexsv/challenge/releases/tag/day-4) |
| 5 | Expert Lab UI Redesign | [Day 5 source](d5/) | — | — |
| 6 | Manager Agent and Tool Execution Lab | [Day 6 source](d6/) | — | — |
| 7 | Persistent Agent Sessions — save and restore chat history and tool results with SQLite | [Day 7 source](d7/) | — | — |
| 8 | Session History and Context — paginate saved conversations and trim Manager history to fit the model | [Day 8 source](d8/) | — | — |
| 9 | Context Management — compare token budgets and extracted key facts while preserving the full dialogue | [Day 9 source](d9/) | — | — |
| 10 | Context Strategies — explore full context, sliding windows, sticky facts, and key-value memory | [Day 10 source](d10/) | — | — |
| 11 | Three-Layer Memory — short-term context, compressed summaries, long-term facts, and SQLite persistence | [Day 11 source](d11/) | — | — |
| 12 | Personalization — user profiles, persistent Habits, instruction detection, and Apply/Discard confirmation | [Day 12 source](d12/) | — | — |
| 13 | Task State Machine — formal task lifecycle, controlled state transitions, code-enforced validation, and pause/resume support (planned) | [Day 13 source](d13/) | — | — |
| 14 | Invariants — session-specific chat rules, server-side redaction, and security logs | [Day 14 source](d14/) | — | — |
| 15 | Versioned Memory — Day 14 baseline prepared for field history and time-based retrieval (planned) | [Day 15 source](d15/) | — | — |
| 16 | MCP Servers — session-scoped tool discovery, multi-server execution, and a durable execution journal | [Day 16 source](d16/) | — | — |
| 17 | MCP Scheduler Server — a layered TypeScript server for SQLite-backed reminders, atomic task execution, and authenticated Streamable HTTP resource updates over SSE | [Day 17 source](d17/) · [Setup and deployment](d17/README.md) | — | — |
| 18 | Scheduler & Background Tasks — autonomous MCP execution, task lifecycle and persistent history, weather collection and aggregation, and scheduled table and chart reports | [Day 18 project](d18/README.md) | — | — |
| 18 | Weather MCP Server — the Scheduler uses `get_weather` to fetch current conditions from Open-Meteo, `save_weather` to store observations in SQLite, and `read_weather_history` to retrieve observations by location and time range | [Weather MCP project](d18-mcp/README.md) | — | — |
| 19 | All Day 19 functionality is implemented and included in Day 18. | [Day 18 project](d18/) | — | — |
| 20 | Multi-server MCP chat — browse the registry, connect servers and use authorized tools in Week 4 | [Day 20 project](d20/README.md) | — | — |
| 21 | RAG Knowledge Base — document ingestion, chunking, indexing, and cited retrieval | [Day 21 project](d21/README.md) | — | — |
| 22 | RAG evaluation and knowledge-base UI refinements in the shared Week 5 project. | [Week 5 project](d21/README.md) | — | — |
| 23 | SQLite FTS5/BM25 lexical search, vector similarity filtering, and Hybrid Search with Reciprocal Rank Fusion (RRF) and independent Top K settings. | [Week 5 project](d21/README.md) · [Evaluation results](d21/docs/evaluations/README.md) | — | — |
| 24 | RAG source citations, verbatim quotation validation, insufficient-evidence handling, and optional Query Analysis with comparative evaluation. | [Week 5 project](d21/README.md) | — | — |
| 25 | Conversational RAG and Task Memory — contextual EN/RU reconstruction, persistent conversations, verified quotations and message-level diagnostics; accepted educational MVP with documented limitations. | [Week 5 project](d21/README.md) · [Day 25 results](d21/docs/day25/results.md) | — | — |
| 26 | Local LLM Integration & Evaluation — native Ollama support, local Qwen evaluation, durable experiment history, native performance metrics, execution diagnostics and comparative reporting. | [Shared application](d21/) | — | — |
| 27 | **Completed.** Centralized AI Configuration for seven system components, with per-component model controls, native Ollama embeddings and validated Qdrant vector retrieval. | [Shared application](d21/) | — | — |
| 28 | **Completed.** Unified response streaming, independent conversation cancellation, live Markdown, and comparative evaluation of five local and cloud LLMs. Open Reports → Day 28 for the benchmark. Owner accepted with known limitations. | [Shared application](d21/) · [Day 28 documentation](d21/README.md#day-28--unified-streaming-and-llm-evaluation) · [Benchmark dashboard](d21/docs/day28/day28-llm-benchmark.html) | — | — |
| 29 | **Completed.** Local LLM optimization benchmark covering 80 measured requests across eight configurations. Reports → Day 29 compares accuracy, latency, throughput, and loaded model allocation by model size, quantization, context window, and prompt strategy. Select a heatmap cell to inspect the measured answer and grading. | [Shared application](d21/) · [Benchmark dashboard](d21/docs/day29/local-llm-benchmark.html) | — | — |
| 30 | **Completed.** Model Routing & Budget Optimization — Playground experiments can validate objective answers, switch models after a permitted failure, or choose the cheapest eligible model under a batch budget. | [Usage and live results](d21/README.md#day-30--model-routing--budget-optimization) · [Analytical report](d21/docs/day30/model-routing.html) | — | — |

Historical tag links point to the original published revisions.

This repository has no repository-wide CI/CD or GitHub Pages configuration. Project-specific deployment instructions are in the corresponding project README.
