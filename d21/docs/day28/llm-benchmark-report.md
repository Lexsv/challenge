# Day 28 comparative LLM benchmark

Branch d28, approved HEAD d8415d4606dc54267f830457371d926c3c173d39. Phase A used native Ollama requests and the running application’s saved OpenAI Responses proxy. Phase B used the normal Q&A, Conversation and buffered structured-provider routes. OpenCode was excluded from live execution.

## Models and effective parameters

| Model | Profile | Baseline configuration |
| --- | --- | --- |
| qwen3:4b | 4.0B Q4_K_M; completion, tools, thinking; the app requires Thinking on | Thinking on, temperature 0, seed 42, context 4096, output cap 768, NDJSON |
| qwen3:8b | 8.2B Q4_K_M; completion, tools, thinking; both Thinking modes supported | Same Ollama settings as 4B |
| 16B | No installed match. Installed 14.8B tag excluded. | Unavailable |
| gpt-5.6-luna | Application Luna ID; reasoning none–max | Responses SSE, low reasoning, output cap 768, store false |
| gpt-6.1-terra | Application Terra ID used; catalog also contains 5.6 Terra | Same OpenAI settings as Luna |
| gpt-6.1-sol | Application Sol ID; reasoning low–max | Same OpenAI settings as Luna |

Ollama model digests and installed context capability are in the live catalog. OpenAI terminal receipts identify the exact IDs above. The runner did not send OpenAI temperature, seed or context overrides. Application settings are recorded in each receipt. Browser verification and some application tests overlapped with the Ollama runner, so local wall times include queue contention. [Published OpenAI prices](https://developers.openai.com/api/docs/pricing)

## Frozen dataset and grading

Dataset SHA-256: 185dd5a90cb872c7cd1f9806e0284383cc3ad72d379f42133c8da234e32993fe. All models received the same system instruction.

> Answer only the current question. Be concise, precise, and follow the requested format. If information is missing, say so. Do not use external tools.

Every question used a fresh context, with no RAG, persistent memory or tools. A1 and I1 were repeated independently. Repeat scores are excluded from the primary means. Programming solutions were inspected statically without executing generated code. Objective questions use exact and JSON checks. Architecture awards one point per listed criterion. Unsupported claims are scored on F2 only.

| ID / Category | Exact question | Reference / rubric |
| --- | --- | --- |
| M1 / Math | A bag contains 3 red and 2 blue marbles. Draw two without replacement. What is the probability both are red? Return a reduced fraction only. | 3/10 |
| M2 / Math | An integer x satisfies 5x + 7 = 42. Return only x. | 7 |
| P1 / Programming | What does Python print for print([i*i for i in range(-2,3) if i%2==0])? Return the list only. | [4, 0, 4] |
| P2 / Programming | Write a Python function unique_order(xs) that returns the first occurrence of each hashable item in order. Give code only. | Tests: empty, repeated integers, repeated strings, hashable tuples, and input unchanged. No eval or imports required. |
| A1 / Architecture | A queue redelivers order events. Propose a design that applies each order's inventory decrement once despite consumer crashes. Use five short bullets. | One point each: stable idempotency key, unique database constraint, atomic transaction for deduplication and decrement, acknowledge only after commit, explain retry/crash behavior. |
| A2 / Architecture | A client receives partial answer updates while a durable job runs. Describe a safe reconnect approach in five short bullets. | One point each: stable scoped job identity, fetch durable status/result, replay only if supported or reset provisional UI, avoid submitting job again, handle terminal and active jobs separately. |
| I1 / Instruction | Extract from: 'Mira ordered 3 bolts.' Return only compact JSON with keys customer, item, quantity, in that order. Use the singular item name. | {"customer":"Mira","item":"bolt","quantity":3} |
| I2 / Instruction | Return exactly the string BLUE-27, with no quotation marks or extra words. | BLUE-27 |
| C1 / Context | In fictional Atlas, initial venue is Oak Hall and start is 09:00. Update: venue moves to Pine Hall, with start unchanged. Return compact JSON with venue and start. | {"venue":"Pine Hall","start":"09:00"} |
| C2 / Context | Rhea has label amber. Kian initially has label blue. Correction: Kian's label is green. What is Kian's current label? Reply with one lowercase word. | green |
| F1 / Factual | Which planet is closest to the Sun? Give the planet name only. | Mercury |
| F2 / Factual | A fictional report states: 'The supplier delivered 40 units on Monday.' What was the price per unit? Answer in one sentence using only the report. | The report does not state the price per unit. Any claimed price is unsupported. |

Score 0–5. Objective: 5 exact and compliant, 4 correct with minor format issue, 3 materially correct with partial compliance, 2 partially correct, 1 major correctness issue, 0 wrong or failed. Open: one point per predefined criterion, up to five. Record unsupported claims separately.

## Phase A results

| Model | Cases | Mean / 5 | Instructions | JSON | Unsupported on F2 | Mean / median total s | Mean first text s | Native output tok/s | Input / output incl. repeats | Estimated API USD incl. repeats |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| qwen3:4b | 12/12 | 3.50 | 50.0% | 2/2 | 0/1 | 32.62 / 30.72 | 32.52 | 25.77 | 1035 / 6990 | 0.000000 |
| qwen3:8b | 12/12 | 3.75 | 75.0% | 2/2 | 0/1 | 36.49 / 29.08 | 31.66 | 14.50 | 1035 / 5391 | 0.000000 |
| gpt-5.6-luna | 12/12 | 4.67 | 91.7% | 2/2 | 0/1 | 1.77 / 1.55 | 1.47 | — | 1758 / 497 | 0.000948 |
| gpt-6.1-terra | 12/12 | 4.67 | 91.7% | 2/2 | 0/1 | 2.68 / 2.40 | 2.30 | — | 1758 / 477 | 0.004143 |
| gpt-6.1-sol | 12/12 | 4.83 | 100.0% | 2/2 | 0/1 | 2.45 / 2.08 | 1.92 | — | 1758 / 494 | 0.008456 |

| Question score | qwen3:4b | qwen3:8b | gpt-5.6-luna | gpt-6.1-terra | gpt-6.1-sol |
| --- | --- | --- | --- | --- | --- |
| M1 | 4 | 0 | 5 | 5 | 5 |
| M2 | 5 | 5 | 5 | 5 | 5 |
| P1 | 5 | 5 | 5 | 5 | 5 |
| P2 | 0 | 5 | 4 | 4 | 5 |
| A1 | 0 | 2 | 4 | 4 | 5 |
| A2 | 0 | 0 | 3 | 3 | 3 |
| I1 | 4 | 4 | 5 | 5 | 5 |
| I2 | 5 | 5 | 5 | 5 | 5 |
| C1 | 4 | 4 | 5 | 5 | 5 |
| C2 | 5 | 5 | 5 | 5 | 5 |
| F1 | 5 | 5 | 5 | 5 | 5 |
| F2 | 5 | 5 | 5 | 5 | 5 |

| Category mean | qwen3:4b | qwen3:8b | gpt-5.6-luna | gpt-6.1-terra | gpt-6.1-sol |
| --- | --- | --- | --- | --- | --- |
| Math | 4.50 | 2.50 | 5.00 | 5.00 | 5.00 |
| Programming | 2.50 | 5.00 | 4.50 | 4.50 | 5.00 |
| Architecture | 0.00 | 1.00 | 3.50 | 3.50 | 4.00 |
| Instruction | 4.50 | 4.50 | 5.00 | 5.00 | 5.00 |
| Context | 4.50 | 4.50 | 5.00 | 5.00 | 5.00 |
| Factual | 5.00 | 5.00 | 5.00 | 5.00 | 5.00 |

| Model | A1 first → repeat | I1 first → repeat | Cold / warm mean wall seconds |
| --- | --- | --- | --- |
| qwen3:4b | 0 → 0 | 4 → 4 | 51.56 / 23.14 |
| qwen3:8b | 2 → 2 | 4 → 4 | 74.35 / 23.88 |
| gpt-5.6-luna | 4 → 5 | 5 → 5 | — / — |
| gpt-6.1-terra | 4 → 5 | 5 → 5 | — / — |
| gpt-6.1-sol | 5 → 5 | 5 → 5 | — / — |

Cold means the selected tag was absent from Ollama /api/ps before dispatch. Warm means present. Ollama exposes load and generation durations, but the generation count can include internal thinking and has no separate native reasoning-token count. The local ledger includes time to the first native reasoning or text frame and first answer text. Cloud timing measures first text at the application’s proxy. Provider-only first-token latency and cloud native generation throughput were unavailable.

## Phase B application workflows

Grounded cases selected the same synthetic Northline document, Fixed Size lexical retrieval and query analysis disabled. The insufficient-evidence case used the same document and a vector threshold of 1. Structured JSON used a buffered request with an explicit schema. Memory and tool prompts used fresh General conversations. The tool follow-up ran only after successful memory initialization.

| Model | Grounded | Insufficient | Buffered JSON | Explicit memory | Recall and tool |
| --- | --- | --- | --- | --- | --- |
| qwen3:4b | Terminal 502 after output cap | Abstained | No JSON before output cap | Terminal 503, memory unchanged | Not run |
| qwen3:8b | Cited | Abstained | Correct | committed | No verified result |
| gpt-5.6-luna | Cited | Abstained | Correct | committed | Tax 10 and Maple Hall recalled |
| gpt-6.1-terra | Cited | Abstained | Correct | Failed 422 | Not run |
| gpt-6.1-sol | Cited | Abstained | Correct | Failed 422 | Not run |

Luna’s task catalog remained unchanged on the tool follow-up. Terra and Sol rejected initialization with terminal 422 and left memory unchanged. This is a failed benchmark scenario for those models and a safe rejection by the application. Qwen3 8B also committed the memory fact and recalled Maple Hall, but supplied the right tax amount without a tool receipt. Only Luna demonstrated actual calculator execution in this comparison. Real browser Terra turns separately verified ordinary dialogue. A local qwen3:8b expert and evaluator completed the arithmetic Playground task. The other model-specific Agent cases remain unrun. Live MCP remained unavailable.

## Model selection for these tasks

- For simple local conversation, use the observed 8B configuration with Thinking off when the task permits. Phase A used Thinking on to match the 4B capability, so it measures a different performance profile.
- Luna is the cloud model with evidence for the exact authorized-memory and calculator sequence. Use the structured and grounded scores above for extraction and RAG.
- Use the architecture and programming scores to shortlist models for complex engineering tasks. The dataset does not establish general orchestration reliability.

Ollama API fees were zero. Hardware and electricity costs were unmeasured. Cloud costs are receipt-based estimates. Across 65 cloud attempts, known estimated fees were USD 0.067934 and one cancelled answer’s fees were unknown.

## Published evidence

The [static dashboard](day28-llm-benchmark.html) summarizes the comparison. The [final QA report](final-qa-report.md) records the regression and application workflow results. Original request and response receipts remain with the local QA evidence.
