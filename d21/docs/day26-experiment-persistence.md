# Week 1 experiment persistence

Week 1 automatically opens the last selected experiment, or establishes a durable default workspace on first use. Manual creation or saving is not required. There is no user-facing Workspace selector. Startup restores the current workspace (the saved browser selection when available, otherwise the latest saved workspace), including experts, tasks, references, criteria, selections and runs, without inference. Other saved workspaces contribute read-only historical results to the unified Results and Comparison views; their configurations and records are not merged or overwritten.

The backend SQLite database is authoritative. Browser storage contains only the last selected experiment ID. Configuration edits save automatically; closing with unsaved changes triggers the browser warning. There is no persistent save-status label. Persistence errors remain visible and **Retry saving** retries storage operations only. Explicit participant/evaluator retry buttons retain their existing inference behavior.

## Architecture and storage

The existing modular monolith owns a separate experiment domain:

`Week 1 UI → revisioned REST writer → experiment routes → validated experiment repository → existing SQLite connection`

The existing execution engine accepts an optional checkpoint callback. In the application it saves the run before inference, each pending attempt before dispatch, each completed/failed receipt, evaluator results, and final state. Concurrent participants already dispatched are allowed to settle before a persistence failure ends the run. Queued work stops after that failure.

Initialization uses the existing additive `CREATE TABLE IF NOT EXISTS` convention in a SQLite savepoint. It does not alter Chat tables or migrate Chat sessions into experiments.

| Table | Columns |
| --- | --- |
| `experiments` | `id` primary key, `name`, JSON `workspace`, `revision`, `created_at`, `updated_at` |
| `experiment_runs` | `id` primary key, `experiment_id` foreign key, JSON `document`, `revision`, `created_at`, `updated_at` |
| `experiment_run_deletions` | deleted run `id` primary key, `experiment_id` foreign key, last `revision`, `deleted_at` |

An index on `(experiment_id, created_at)` supports opening an experiment. JSON validity, required values, and positive revision constraints are checked. Related writes use savepoints and parameterized SQL. Run IDs cannot be reassigned between experiments.

## REST contract

All routes use the existing local application request boundary (`X-Day18-UI: experiments`, loopback host/socket and origin checks). This is a local single-owner application boundary, not multi-user authentication.

| Method and path | Request / result |
| --- | --- |
| `GET /api/experiments` | Named summaries: ID, name, revision, timestamps |
| `POST /api/experiments/default` | `{workspace}` → existing default workspace or atomically created default; never overwrites existing configuration |
| `DELETE /api/experiments/:id/runs/:runId` | `{expectedRevision}` → delete one inactive run after UI confirmation |
| `POST /api/experiments` | `{id, name, workspace}` → created experiment |
| `GET /api/experiments/:id` | Summary plus workspace and `{revision, run}[]` |
| `PUT /api/experiments/:id` | `{workspace, expectedRevision}` → updated summary |
| `PUT /api/experiments/:id/runs/:runId` | `{run, expectedRevision}` → acknowledged revision; use revision 0 for a new run |
| `DELETE /api/experiments/:id/runs` | `{expectedRevisions: {runId: revision}}` → clear the selected experiment's runs after UI confirmation |

Deletion uses a transaction and checks the stored run revision and active state. Clear Results checks the complete experiment revision map, regardless of display filters or pagination. Tombstones prevent deleted run IDs from being recreated by stale saves, including requests claiming revision zero. Tasks, configuration and other experiments remain intact. Lost deletion acknowledgements can be retried idempotently.

Stale writes return 409. Repeating an identical acknowledged-or-unacknowledged write is idempotent. The browser serializes writes and retains failed checkpoints for save-only retry. Creation retains its client-generated ID across a lost acknowledgement. Validation rejects unknown fields and credential-shaped configuration fields; existing diagnostic sanitization and execution-parameter allowlisting are reused. Requests are bounded to 4 MiB, nesting depth 30, and 100,000 JSON nodes.

## Historical integrity and reports

Each run captures its task/version, question, reference, criteria, experts, evaluator settings, provider/model identities, validation policy, and provider endpoints. Completed attempts retain their actual model, execution parameters (including Thinking), text, status, diagnostics, usage, native timing and available cost. Missing metrics remain missing. Local inference cost remains N/A.

The repository rejects changed historical snapshots, removed attempts, and rewritten completed provider output. Existing manual verdict overrides remain editable. Later expert/task edits affect new runs only. All saved runs feed the existing individual result dialogs, comparison report and comparison PDF export. No parallel reporting subsystem is introduced.

## Interrupted work and limits

- Opening an in-flight checkpoint projects it as interrupted and changes unfinished attempts to incomplete without fabricating output, usage, cost, or completion time. Saved receipts remain intact. No inference automatically restarts.
- Execution still runs in the browser. A response that has not reached a successful checkpoint cannot be recovered after the tab is closed. Keep the tab open while resolving save failures.
- There is no cross-tab execution lease: another tab opening an active checkpoint treats it conservatively as unfinished. Use one active execution tab per experiment. Revision conflicts prevent silent stale overwrites; reopen saved state in another tab to reconcile a conflict.
- The local MVP loads saved experiment history together and paginates the filtered presentation (10/25/50/100 runs). Server-side pagination, retention policies, remote-user authorization and background execution remain outside scope.
- Raw active checkpoints cannot be deleted by another tab. Backend startup persists their interrupted projection and advances the revision. An abandoned checkpoint after a browser-only reload may remain deletion-protected until backend restart; there is no execution lease or heartbeat.
- Previously lost volatile Week 1 state cannot be reconstructed. No credentials, Chat histories, documents, indexes, or frozen benchmark data are migrated or replaced.

## Results presentation

All saved runs appear newest first. Actual-model and technical-status filters are combined before pagination; empty groups are hidden. Comparison reports and PDFs use the complete remaining dataset, independently of filters. Clear Results affects all runs in the current writable workspace after a count-bearing confirmation; other workspaces remain intact. Historical read-only runs cannot be retried or deleted from this view.

Timeout is a separate amber clock status derived only from recorded timeout status/category. New timeout diagnostics capture the actual configured limit; Result Details retains elapsed time, partial output and available metrics. Unknown historical values display N/A. Generic historical failures are not reclassified based on duration or error prose. Without a complete answer, correctness remains Not evaluated. Existing request limits, inference and evaluation behavior are unchanged.

## Development verification

Focused tests live in `server/experiment.node-test.mjs` and `src/experiment-persistence.test.ts`. They cover additive migration, isolation, immutable snapshots, idempotence, stale revisions, restart, interrupted work, safe contracts, ordered checkpoints, failures, and save-only retries. Browser verification uses synthetic providers and a disposable backend database; real model quality and benchmark acceptance require independent review/QA.
