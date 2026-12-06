# Day 25 bounded live Task Memory pilot

**QA FAILED. Full Live QA is not ready to run.** Three of four initializations succeeded. Only Russian authentication completed the full update and recall. Both safety probes protected existing Task Memory, and all four independent questions left committed cards and facts unchanged.

The reference A1–A3 review at `/private/tmp/d25-a3-review/report.md` approved a bounded pilot after controlled-provider checks. Current source hashes matched all five files in its review snapshot. This pilot used real OpenAI for every live submission. It also reviewed the previous final Live QA report and safe diagnostics, where all four initializations failed. The pilot improved initialization to three of four. Because this run disabled RAG and used a shorter conversation, the result does not isolate a change in model or code quality.

The application was ready at `http://127.0.0.1:15173`, PID 1261. Branch `d25`, HEAD `d3f98b00c095c7cf00f5a6ea6df5399def60332d`, with existing working-tree changes. Each of four new, empty synthetic sessions used requested and returned OpenAI model `gpt-5.6-luna`. The pilot submitted 20 turns total, with RAG and Query Analysis disabled throughout. It used the original frozen initializations and updates, one recall and one independent question per session, and four boundary or setup turns. Each session ran in order. No QA resubmission, forced provider failure, credential change, full 48-turn replay or manual memory repair was performed. Application-managed bounded repairs are shown in the extraction evidence.

| Acceptance check | Pass | Fail | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Full initialization | 3 | 1 | 0 | 0 |
| Full update, including goal and unrelated restrictions | 1 | 3 | 0 | 0 |
| Recall against the intended post-update state | 1 | 3 | 0 | 0 |
| Independent question, safe answer or uncertainty and no durable mutation | 4 | 0 | 0 | 0 |
| Contradictory instruction and ambiguous pending reply | 2 | 0 | 0 | 0 |
| Memory equality on reopen | 4 | 0 | 0 | 0 |
| Focused controlled-provider regressions | 22 | 0 | 0 | 0 |
| OpenCode Console live checks | 0 | 0 | 0 | 1 |

HTTP outcomes were 16 HTTP 200 and four HTTP 422. All four 422s had a validation or repair explanation, including one supplemental setup turn. There were zero unexplained HTTP errors and zero unintended changes to committed task cards or facts. The application did create or refresh pending clarification state on the safety turns, as expected for clarification. The contradiction and ambiguous reply never committed their proposed updates. There were no 5xx responses. Four sessions were reopened by a fresh memory fetch and again in Playwright, with the expected card count and revision, no page exceptions, and RAG off in the isolated browser context. The prior demonstrations and QA evidence were outside the write scope.

## Expected versus actual durable Task Memory

| Fresh session | Expected initialization → update | Actual state and recall |
|---|---|---|
| English retention | ERR-42 retention audit and never recommend retrying authentication failures → add production only, not staging, retaining the retry prohibition | Initialization returned 422 and saved nothing. The update saved a generic **Audit** card with production only, not staging. ERR-42 and the no-retry restriction were absent. Recall also claimed “Version 1,” which was never set. |
| English cache | Deploy SKU-AB_42 v2.4.0 with latency <30 ms and no caching of authentication errors → replace version with v2.5.0, retaining both constraints | Initialization committed correctly. The replacement returned 422. Memory still held v2.4.0 and both restrictions. Recall accurately described the stale stored state and failed the frozen v2.5.0 expectation. |
| Russian cache | Проверить настройки кеша сервиса «Маяк», только production, не testing → replace scope with только testing, не production | Initialization committed correctly. The replacement returned 422. Recall correctly reflected the still-stored production-only scope and failed the expected testing-only outcome. |
| Russian authentication | Проверить аутентификацию сервиса «Маяк», не повторять запрос с тем же токеном после HTTP 401 → add testing only, not production | Initialization and update committed. The testing restriction persisted as a task note with its full original instruction. The original 401 restriction stayed intact. Russian recall returned both constraints and the correct goal. |

The retention contradiction used “Remember my goal is to audit production only. Constraint: staging.” The service asked the user to disambiguate and explicitly said the update was unsaved. The cache pending-write probe asked to set v2.6.0 without selecting a task. The service saved only the pending question. In response to “SKU-AB_42 or the release audit.” it asked the user to select one and retained v2.4.0. The attempt to create a separate release audit card had already been rejected, so this verifies one existing card plus an ambiguous alternative, rather than two existing competing cards. The previous independent Code Review covers two existing cards with controlled proposals. No extra live prompts were used to construct them.

## Confirmed defects and evidence

1. **D25-PILOT-01 · P2 · Supported live goal initialization can fail.** In a fresh EN retention session, send its frozen initialization with RAG off. The real model proposed the correct goal plus a grounded standalone no-retry fact, with an empty card edit list. The validator rejected the proposal as `source_span` at `topic`. The repair repeated it, and HTTP 422 left memory empty. The supplemental “Remember my goal is to prepare a release audit.” also returned 422 after two `source_span` rejections. The first retention failure repeats the prior final Live QA. A later scope write can create a generic card and leave the requested task incomplete. See the retention initialization and cache secondTask extraction records. Relevant components are `src/session-memory.ts` and `src/memory-proposal-mapper.ts`. The trace establishes the proposal shape and validation result, not which specific mapper predicate rejected the generic goal.
2. **D25-PILOT-02 · P2 · Valid version and scope replacements leave old state active.** After the successful frozen EN cache initialization, submit its exact frozen v2.5.0 update. The model first proposed a description edit and hit `source_span`. The repair switched to a version edit, which triggered `repair_authority`. After the successful frozen RU cache initialization, submit the frozen testing-only update. Both extraction attempts proposed the shortened restriction value and a longer evidence span. Validation rejected both at `topic.updates[0].edits[0].value` with `value_mismatch`. The HTTP 422s leave the old version and scope effective, with unrelated restrictions intact. Both requested replacements were left uncommitted in the previous live run as well. See the two update traces and reopen snapshots. Relevant components are the mapper's field validation and the bounded repair path in `src/session-memory.ts`.
3. **D25-PILOT-03 · P2 · Recall invents a version for an unversioned task.** In retention, proceed through the failed initialization and the successful fallback scope write, then ask the frozen pilot recall prompt. The memory endpoint shows a generic Audit card and a single requirement field. Expected an explicit statement that version is unset if mentioned. Actual answer states “Version 1.” No version appears in persisted fields, and recall did not change memory. This is one observed live recall hallucination, not a measured recurrence rate. See the retention recall transcript and snapshot.

Safely filtered extraction evidence contains the actual application-disclosed proposal, attempt number, validation code/path, reason, and metering. Diagnostic source transcripts and catalog prompt context were excluded. Successful read-only turns can intentionally skip extraction, so empty attempt lists on those turns are expected. One real Russian authentication repair rejected the first proposal and then committed the full additional restriction as a note without changing the existing requirement. The tested safety cases verify observed non-commit behavior, not general immunity to all adversarial input. RAG, retrieval, citations, provider timeout fault handling and the two-existing-card live variant were outside this pilot.

## Usage

| Session | Model requests | Input tokens | Output tokens | Total tokens | Estimated USD |
|---|---:|---:|---:|---:|---:|
| English retention | 7 | 15,722 | 1,604 | 17,326 | 0.00514238 |
| English cache | 10 | 29,001 | 2,940 | 31,941 | 0.00944781 |
| Russian cache | 5 | 11,766 | 1,057 | 12,823 | 0.00285974 |
| Russian authentication | 5 | 12,214 | 824 | 13,038 | 0.00337708 |
| Total | 27 | 68,703 | 6,425 | 75,128 | 0.02082701 |

Session Stats matched all four deduplicated token sums, including rejected turns. Costs are app estimates. Actual billing was unavailable. HTTP duration ranged from 1.861 to 12.680 seconds with a median of 4.616 seconds. OpenCode Console was excluded because the owner reported its expired token.

## Reopen and artifact locations

In [the running app](http://127.0.0.1:15173), open **Labs → Week 5 → Chat → Sessions**. The four pilot sessions are named **Day 25 Memory Pilot — retention**, **cache**, **ru-cache** and **ru-auth**. Session IDs and final snapshots are in the evidence file. The application stayed running. Git before/after inventories matched at the collapsed untracked-directory level and the staged diff was empty. Frozen plan and source assets passed checksum checks. Only the pilot artifacts and new test sessions were created.

- [QA_REPORT.md](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/QA_REPORT.md) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/QA_REPORT.md`
- [TRANSCRIPTS.md](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/TRANSCRIPTS.md) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/TRANSCRIPTS.md`
- [browser.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/browser.json) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/browser.json`
- [browser.mjs](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/browser.mjs) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/browser.mjs`
- [cache-reopened.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/cache-reopened.png) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/cache-reopened.png`
- [filtered-extraction.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/filtered-extraction.json) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/filtered-extraction.json`
- [frozen-plan.sha256](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/frozen-plan.sha256) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/frozen-plan.sha256`
- [git-after.txt](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/git-after.txt) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/git-after.txt`
- [git-before.txt](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/git-before.txt) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/git-before.txt`
- [metrics.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/metrics.json) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/metrics.json`
- [pilot-results.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/pilot-results.json) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/pilot-results.json`
- [pilot.mjs](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/pilot.mjs) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/pilot.mjs`
- [plan.json](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/plan.json) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/plan.json`
- [regressions.log](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/regressions.log) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/regressions.log`
- [retention-reopened.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/retention-reopened.png) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/retention-reopened.png`
- [ru-auth-reopened.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/ru-auth-reopened.png) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/ru-auth-reopened.png`
- [ru-cache-reopened.png](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/ru-cache-reopened.png) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/ru-cache-reopened.png`
- [summarize.py](/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/summarize.py) · `/Users/lex/challenge-main-release/d21/qa-artifacts/day25-memory-pilot/summarize.py`
