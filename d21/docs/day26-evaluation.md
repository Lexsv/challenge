# Day 26 — Local model evaluation

The frozen original benchmark contains ten questions repeated across five supported
configurations: Qwen3 4B Thinking on; Qwen3 8B and 14B Thinking off/on. These are
50 original executions, not 50 distinct questions. Dispatch was sequential: each
case was checkpointed before the next began. No inference was repeated for release.

The original case records and rubric distinguish technical completion from answer
quality. They record 36 succeeded, six incomplete and eight failed cases without a
provider receipt. Of the completed answers, 31 were scored correct and five incorrect.
The [overview table](../README.md#recorded-day-26-local-model-evaluation) gives the
per-configuration counts. Failed or incomplete outputs are not correct answers.

The six incomplete cases belong to the 4B Thinking configuration. The eight
no-receipt failures belong to 8B Thinking (two) and 14B Thinking (six). A later
manual retry may change the latest visible result, but its attempt and metrics
remain separate from the original benchmark. Release counts use the frozen case
records, not the latest mutable UI projection.

## Measurement limits

- Native receipts exist for 42 original cases. Missing usage for the other eight
  must not be treated as zero. Client elapsed time is not native generation time.
- Generation speed is `eval_count / (eval_duration / 1e9)`; prompt processing speed
  is `prompt_eval_count / (prompt_eval_duration / 1e9)`. Nonpositive or missing
  durations yield N/A. Loading and total native durations are separate metrics.
- Model size, Thinking, hardware, warm/cold loading and output limits affect latency.
  This small sequential experiment is not a general model ranking or throughput test.
- The rubric's original scores are retained; later manual reviews and retries must
  be identified separately. No claim of guaranteed accuracy or production readiness
  follows from these measurements.
- Timeout requires structured timeout evidence. Output Limit Reached requires native
  completion metadata such as Ollama `done_reason: "length"`; token count alone is
  insufficient. Suspected Hallucination describes unverifiable memory evidence, not
  a general semantic fact-checker. These diagnoses do not replace correctness scoring.
- Local inference cost is N/A; electricity and hardware costs were not measured.
  Ollama embedding model discovery is supported, but embedding execution is not.

Raw benchmark exports, request/response captures, local infrastructure settings and
QA recordings remain private. Public deterministic tests use controlled synthetic
fixtures; they validate contracts rather than live model quality. The frozen dataset,
original records and local SQLite history are preserved without rewriting them.
