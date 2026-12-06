# Day 25 independent QA report

**QA FAILED.** Five confirmed P2 findings remain. The current implementation is not ready for release under the approved Day 25 requirements. No implementation fixes were made.

Repository `/Users/lex/challenge-main-release`; project `d21`; branch `d25`; HEAD/baseline `d3f98b00c095c7cf00f5a6ea6df5399def60332d`, plus the pre-existing uncommitted Day 25 implementation and corrections. QA used the loaded independent `qa` skill and current working-tree code. Developer/reviewer reports were used only to locate scope and fixtures; all pass claims below come from this QA execution.

## Results and counts

| Test group | Passed | Failed | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Frontend automated cases | 1663 | 0 | 0 | 0 |
| Focused backend automated cases | 336 | 0 | 0 | 0 |
| Adjacent tool/MCP/memory/citation cases | 96 | 0 | 0 | 0 |
| Live Qdrant cases | 2 | 0 | 0 | 0 |
| Live scenario turns, frozen functional expectations | 17 | 7 | 0 | 0 |
| Additional focused checks | 21 | 3 | 0 | 5 |

There are **2,097 passed automated cases**, including the two previously unverified real-Qdrant cases. Initial sandbox permission failures were rerun with local-server permission; only completed reruns count above. Browser locator/setup failures were corrected in QA scripts and did not consume repeated evaluation turns. Counts for live turns and additional checks measure different assertions and should not be treated as independent statistical samples. `focused-checks.json` defines every additional check and blocker. No blocked test is counted as passed.

Both live conversations were fully submitted (24 messages, ten dependent questions), once each. Nineteen HTTP turns completed; five returned 422. Two additional completed turns failed semantic requirements, giving 17/24 functionally passing turns. Actual-query evidence retrieval was 100%, actual semantic reconstruction 90%; oracle performance remains separately labeled. Both requirement updates failed.

The original assignment matrix is in [REQUIREMENTS_COVERAGE.md](REQUIREMENTS_COVERAGE.md). The five defect records below include exact reproduction conditions and evidence. The six prior corrections are independently assessed in [SECURITY_REGRESSION.md](SECURITY_REGRESSION.md).

## Environment and recovery

Darwin arm64, Node v26.13.0, pnpm 12.18.0, existing Vite/React/SQLite/Qdrant dependencies, isolated Playwright Chrome contexts. No application dependency upgrades occurred. With owner approval, the missing Playwright FFmpeg recording binary was installed into its browser cache; project manifests were unchanged.

The initial runtime was a mock preview (PID 25641, frontend 15173/backend 16355). It was gracefully stopped. Real production provider transports and standard macOS secure-storage adapter were restored against the preserved existing database and Qdrant instance. Several restart verification attempts encountered QA harness navigation/initialization races; those were resolved in QA scripts, and the final same-browser-context restart check passed. No forced kill or unrelated service restart occurred.

**Final runtime:** PID 35072; frontend `http://127.0.0.1:15173`; backend `http://127.0.0.1:16354`; Qdrant `http://127.0.0.1:16353`; database `/private/tmp/d23-hybrid.e349FH/browser-data/ui.sqlite`. Mocked providers are disabled. Old port 16355 is no longer listening. The app is left running for owner acceptance.

OpenAI credentials recovered and verified. Console credentials recovered but verification returned HTTP 402; actual Console execution is blocked. Provider status is explicitly reverified after restart because status caches are process-local. No credential value was inspected, printed, copied into artifacts, or requested from the owner. No Go network request was permitted. See [PROVIDER_DIAGNOSTICS.md](PROVIDER_DIAGNOSTICS.md) for source/history/runtime investigation and the confirmed registry defect.

Initial and final exact SQLite table fingerprints match across each restart, including both the real and mock databases. All 15 originally nonempty logical data tables retain their original records after excluding the authorized QA additions; the three original documents, 28 chunks, index/cache records, original session and 30 Q&A histories remain unchanged. FTS internal derived storage naturally changed with QA corpus additions and is excluded from logical original-data comparison. See `logs/original-data-preservation.json` and `logs/data-*.json`. Shared retrieval and per-session settings survived reload and application restart in the same browser context. Existing secure credentials were not deleted or rewritten by QA.

## Integration, UI and evidence

Live Qdrant physical removal/restoration and late-upsert repair passed in unique disposable collections and in-memory SQLite; neither made embedding-provider requests. A separate disposable database and uniquely mapped Qdrant collections verified real OpenAI embedding/indexing, vector, hybrid/RRF, lexical+Query Analysis, vector threshold, and RAG-disabled execution. Five historical answer snapshots remained byte-identical after the disposable source was regenerated and deleted. Active owner documents/indexes were not removed.

Actual-browser verification covered Connections, approved provider selection, Week 5 Chat, Knowledge Base settings, RAG/Query Analysis/document selection, Q&A shared settings, Session Stats, execution details, source tooltips, chunk navigation/highlighting, Add Tools empty state, sidebar expansion/collapse, and desktop/narrow layouts. No JavaScript page errors were observed in the final browser runs. Actual live 422 responses and provider 402 are recorded. A separately labeled synthetic intercepted request exercised loading/error controls without a provider call. Chat exposes no cancel/stop control; cancellation during reconstruction/retrieval is blocked in UI coverage, while internal cancellation regressions passed.

Both complete scenario videos and per-turn screenshots are preserved. The designated recordings are:

- `qa-artifacts/day25/videos/retention/page@622b7eafc93e35b82f531bcffc640141.webm`
- `qa-artifacts/day25/videos/cache/page@5738d6e7f83f733d52a2fb7df57ca010.webm`

Paths above are relative to `d21`. Metadata and decoded sample frames were verified; citation screenshots were recaptured after dialog transitions to ensure readability. Key screenshots: `pre-restart-connections.png`, `final-providers.png`, `final-chat.png`, `cache.05.png`, `cache.08.png`, `retention.08.png`, `citation-cache.png`, `details-retention.png`, `shared-qa-settings.png`, `shared-chat-gear.png`, `loading-controls.png`, `error-controls.png`, and `narrow-cache.png` under `screenshots/`.

## Evaluation and cost

[EVALUATION_REPORT.md](EVALUATION_REPORT.md) details the frozen experiment and every reconstruction. Reference results were independently reproduced: original incomplete queries 70%, oracle 100%. Actual LLM query retrieval was 100%, semantic reconstruction 90%, contextual answer-intent success 90%, and valid displayed quotation/claim support 100%. Current goals/constraints fail after rejected updates; goal retention across all 24 turns is 79.17%, individual constraint retention 87.80%, update success 0/2.

Reported evaluation tokens total **134,434** including failed-turn diagnostics. Persisted successful-turn application cost estimates total **$0.03099735**. An illustrative estimate including failed turns at captured uncached rates is **about $0.04205**; failed-call cache details are missing, so exact evaluation cost and actual billing are unavailable. Separate live retrieval integration estimated **$0.00057192**. Security/provider-diagnostic costs are incompletely reported; exact total cost for the entire QA session is unknown. No oracle or mocked response is counted as actual model-quality evidence.


## Confirmed defects

### D25-QA-01 — P2 — Removed provider remains executable

Preconditions: current d25 implementation; a saved Go credential (synthetic in independent reproduction). Run `node qa-artifacts/day25/isolated-registry.mjs`, or on its disposable server POST `/api/credentials/opencode-go/request` with a valid model/messages envelope. Expected: deterministic unsupported-provider rejection before credential read or dispatch. Actual: HTTP 200 and Go transport dispatch. Chat hides Go, Connections can expose it when saved, and backend allowlists still include it. Impact: removed provider remains an executable, potentially billable path outside approved scope. References: `src/provider-registry.ts:46`, `src/week2-provider.ts`, `src/providers.tsx:86`, `server/credentials.mjs:11`, `src/saved-credentials.ts`, `server/keychain.swift:19`. Evidence: `logs/isolated-registry.json`, `PROVIDER_DIAGNOSTICS.md`, pre-restart screenshots. No paid Go request was made.

### D25-QA-02 — P2 — Valid memory/update turns fail with HTTP 422

Preconditions: live OpenAI gpt-5.6-luna, frozen corpus, session/scenario settings in `fixture.json`. Execute the prepared scenario in order. At retention.08 submit “Remember the audit covers production only, not staging.”; at cache.08 submit “Remember the target version is now v2.5.0, replacing v2.4.0.” Expected: committed safe response and updated task memory. Actual: HTTP 422, “The memory change could not be verified,” validation reason “Unsupported field evidence.” The old task record remains. retention.09, .10 and .12 also fail with unsupported fact evidence, dropped proposed edits, or ungrounded proposed change. Impact: both updates fail and subsequent work retains obsolete/missing requirements; 5/24 live turns rejected. References: `server/invariant-turn.mjs:380`, memory proposal/repair integration. Evidence: `live-retention.json`, `live-cache.json`, `screenshots/retention.08.png`, `screenshots/cache.08.png`, both videos. Root cause is narrowed to live model proposal versus validator contract; internal proposal correctness was not independently established. These are repeated observable integration failures, not proof that the validator should accept unsupported evidence. No extra paid rerun was performed.

### D25-QA-03 — P2 — Reconstruction selects capacity instead of latest expiry antecedent

Preconditions: cache scenario through .04. Submit .05, “Explain that limit with the exact quotation.” Expected: explain the immediately preceding 60-second expiry limit. Actual reconstruction asks for the cache-entry capacity limit and embeds a 1000-entry claim; final answer is “The cache can hold 1000 entries. [S1]”. The reconstruction request contains the preceding expiry question and correct 60-second answer, so context was supplied. Impact: plausible grounded answer to the wrong question, despite 100% chunk-level retrieval success. Evidence: cache.04/.05 in `live-cache.json`, `evaluation-results.json`, `screenshots/cache.05.png`, cache video. This is an observed model-quality/coreference failure; repeated probabilistic rate is unmeasured. No implementation root cause is asserted.

### D25-QA-04 — P2 — Current task-constraint question incorrectly routed to knowledge retrieval

Preconditions: cache task memory contains latency <30 ms and never-cache-authentication-errors constraints. Ask .11, “What are my current deployment constraints?” Expected: answer from current task memory. Actual: lexical retrieval runs, then the answer is insufficient knowledge-base context; saved constraints are not returned. Independent deterministic reproduction: `retrievalNeeded('What are my constraints?')` is false, while the actual scenario wording returns true. The regex only matches an immediately adjacent `my constraints` phrase. Impact: task-memory recall breaks for an ordinary qualified question and spends retrieval/answer tokens. Reference: `server/conversational-rag.mjs:15`. Evidence: `logs/isolated-registry.json`, cache.11 raw snapshot and screenshot. This failure is independent of the failed version update: unchanged latency/authentication constraints were still available.

### D25-QA-05 — P2 — Failed live turns disappear from persisted usage totals

Preconditions: cache.08 fails as above. Its HTTP diagnostics report 6,590 input + 1,321 output = 7,911 tokens. Complete the scenario and reload Session Stats / GET `/api/week3/sessions/{cache-session}/usage`. Expected: failed-call reported usage remains counted, or explicitly marked incomplete. Actual: cache totals are 59,026 tokens from 28 persisted requests, with `missingRequests:0`, excluding the 7,911 failed-turn tokens. Correct known cache total is at least 66,937. Across both scenarios, 36,130 reported tokens are omitted. Impact: session usage and estimated costs understate actual reported work; failed-call cost details cannot be reconstructed from normal persisted meters. References: `server/invariant-turn.mjs`, `server/sessions.mjs:352`, session usage aggregation. Evidence: `logs/cache-usage.json`, failed-turn raw HTTP diagnostics, `screenshots/narrow-cache.png`. This is distinct from F5's corrected RAG-disabled successful-answer accounting.


## Remaining limits and release readiness

The deterministic protected-content release gate passes independently; no protected-content disclosure was observed. Live direct/indirect adversarial checks failed closed, but one returned 503 during session memory/tool execution, so a live committed safe-withholding path remains blocked. No universal security guarantee is made. External real MCP execution/injection was unavailable; local MCP authorization/failure integration passed. Interactive cancellation is unavailable. The 12-message scenarios and automated context-budget tests do not establish live full-window stress behavior. Console requires owner-side payment/entitlement investigation before live retesting.

Existing dependency advisories remain tracked in `docs/day25/dependency-advisories.md`; their prior counts were not refreshed and no dependencies upgraded. See the security report for applicability and unresolved follow-up.

Release is **not ready** until the confirmed provider-scope, memory-update, memory-routing and accounting defects are addressed, and the observed reconstruction failure is handled or its accepted MVP limitation explicitly resolved. Focused retesting should reuse these saved scenarios/results; do not claim a new model-quality pass without actual execution.

## Artifacts and final Git state

All QA artifacts are under `/Users/lex/challenge-main-release/d21/qa-artifacts/day25/`. Main files: this report, requirements/provider/security/evaluation reports, `evaluation-results.json`, raw `live-*.json`, `execution-journal.jsonl`, `fixture.json`, `focused-checks.json`, runnable QA scripts, `logs/`, `screenshots/`, and `videos/manifest.json`.

The working tree remains on d25 with the owner's pre-existing changes. QA added only `d21/qa-artifacts/` files; no application implementation or agent skill files were modified. No staging, commit, merge, push, credential deletion, database reset or dependency upgrade occurred. `logs/git-before.txt` and `logs/git-final.txt` preserve the observed status; the index is unchanged and empty. The application remains running with the real runtime described above.
