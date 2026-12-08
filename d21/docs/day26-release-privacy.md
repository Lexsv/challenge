# Day 26 — Publication privacy

Day 26 excludes local QA archives, benchmark exports, request/response captures,
SQLite databases and sidecars, runtime logs, environment configuration, screenshots
and recordings from publication. Local files and benchmark history are preserved.
Portable examples use environment variables and a localhost Ollama endpoint.

Some Day 25 QA evidence had already been published with machine-specific local
paths. With owner authorization, those tracked files are removed from subsequent
Git snapshots and ignored. This is prospective remediation: earlier published
commits still contain the old evidence. History is not rewritten and no force push
is used. Removing files from the current tree does not retract previous copies.
No sensitive values are reproduced in this note.

Tests previously reading QA archives now use focused synthetic domain fixtures in
`server/fixtures/`. These retain required scenario wording, proposals and state
assertions without publishing raw transport recordings or machine configuration.
Original QA files are not modified. Detailed release audit logs remain local.

Captured execution payloads are useful locally but can contain user-provided content
beyond redacted credentials. They should not be published as ordinary source assets.
The application remains a local educational MVP, not a multi-user security boundary
or a guarantee that every possible form of sensitive text can be automatically found.
