# Provider investigation

**Confirmed root cause: the running application was a mocked-provider preview, while current source still globally registers OpenCode Go.** This is not solely stale browser state.

Before restart, PID 25641 owned both 15173 and 16355, with cwd `d21`. Its launcher `/private/tmp/d25-corrections-preview/server.mjs` imported current working-tree modules, injected a credential store whose `status()` always returned true, injected synthetic model responses, disabled external vector access, and opened `/private/tmp/d25-corrections-preview/data/synthetic.sqlite`. The mock store made Go appear saved. No real secret values were read or printed during investigation.

Evidence: `screenshots/pre-restart-connections.png`, `screenshots/pre-restart-chat.png`, `logs/pre-restart-ui.txt`, `logs/pre-restart-health.json`. The initial `/api/credentials` aggregate GET returned 405; this was a probe of an unsupported aggregate endpoint, not an application defect. Subsequent probes used per-provider endpoints.

| Layer | Observed source of provider authority |
|---|---|
| Registry | `src/provider-registry.ts:46` contains OpenAI, Console, Go; Go has `week2:false`. The factory registers both console and go adapters; Go is `savedOnly`. |
| Connections | `src/providers.tsx:86` uses `registry.executionOptions` filtered by saved-credential state. The mock reported all providers saved. |
| Chat | `src/week2-provider.ts` filters `providerInfo` using `week2`; Week 5 reuses this selector. This removes Go from Chat options only. |
| Endpoints | `src/provider-endpoints.ts` separately declares Go's inference endpoint. |
| Credential state | `src/saved-credentials.ts` separately enumerates three saved providers. |
| Backend execution | `server/credentials.mjs:11` separately allowlists all three provider endpoints. |
| Secure registration | `server/keychain.swift:19` and `server/file-credential-store.mjs:6` retain Go in their provider allowlists. Only adapter source and application presence/status APIs were inspected; no Keychain contents, credential files, environment files or reveal endpoint were inspected. |

Git history places both the retained Go registration and Chat-specific removal in the d21 introduction, commit `423fc78`, dated 2026-11-30 19:13:16 -0500. The relevant registry, endpoint, credential and Chat-filter files have no Day 25 working-tree diff. Baseline and HEAD are both `d3f98b00c095c7cf00f5a6ea6df5399def60332d`. The implementation limits removal to the Chat filter rather than enforcing the owner's global approved scope. No evidence establishes a later global removal followed by reintroduction. Provider definitions are duplicated across these layers.

Independent isolated HTTP reproduction (`isolated-registry.mjs`, `logs/isolated-registry.json`) uses synthetic credentials and a synthetic transport. `POST /api/credentials/opencode-go/request` returns HTTP 200 and reaches the configured Go transport. Unknown `removed-provider` returns 404 without dispatch. A Go Chat turn with an unsupported synthetic model fails on model-budget validation, not a deterministic removed-provider authorization check. No real or paid Go request was made.

All pre-restart connections were “Not verified” because the credential router's verification map starts unchecked and the synthetic store's saved flag does not imply a verified connection. Verification status is process-memory state in `server/credentials.mjs:76`; it resets on restart, while credentials persist. Saved, unchecked, and successfully verified are different states.

The restored real runtime uses `/private/tmp/d23-real-qa-1dr1jfwv/start-real-qa.mjs`, current d21 source, default macOS Keychain adapter, default production provider/embedding transports, the existing database `/private/tmp/d23-hybrid.e349FH/browser-data/ui.sqlite`, and actual Qdrant at `127.0.0.1:16353`. It injects only the real Qdrant adapter targeting that existing QA instance; it does not inject mocked providers. Frontend 15173 proxies to backend 16354. Node's existing launcher uses `envDir:false`, so QA did not access environment files.

After restart and explicit verification, OpenAI is saved/verified. Console is saved but verification yields `retryable`, reason `http-402`; the UI shows “Check unavailable — Retry.” The likely issue is provider-side payment/account entitlement; the owner should verify that account independently. Credential values are not needed for diagnosis. Real Console conversation coverage is blocked. Go no longer appears in the restored Connections screen because it is not reported as saved in that runtime; its executable code path remains and is a confirmed defect, D25-QA-01.

Both initial and final restart fingerprints match exactly. Old listeners terminated gracefully; no unrelated services restarted. Original sessions, documents, cached embeddings, index manifests and all 30 historical Q&A records remained unchanged. The mock database was also preserved. Fresh QA sessions and synthetic documents were added through authorized application APIs. Final runtime evidence is `logs/final-runtime.json`, with screenshots `final-providers.png` and `final-chat.png`.
