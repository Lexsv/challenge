import { indexing as working } from "./knowledge-document-state";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { KnowledgeCard } from "./knowledge-base-common";
import { indexRequest } from "./knowledge-api";
import {
  collections,
  defaultEmbeddingModel,
  embeddingModels,
  type EmbeddingModel,
} from "./embedding-config";
import {
  strategies,
  type Strategy,
  type ChunkBatch,
} from "./knowledge-chunk-config";
interface Quote {
  ticket?: string;
  strategy: Strategy;
  collection: string;
  model: EmbeddingModel;
  total: number;
  required: number;
  indexed: number;
  reusable: number;
  tokens: number;
  cost: number;
  documents: { title: string; batch: string }[];
}
interface Receipt {
  actualTokens: number | null;
  durationMs: number;
  cost: number | null;
  dimensions: number;
  verifiedAt: string;
}
interface Job {
  id: string;
  document_id: string;
  batch_id: string;
  strategy: Strategy;
  model: EmbeddingModel;
  dimensions: number;
  collection: string;
  status: string;
  expected: number;
  verified: number;
  uploaded: number;
  requests: number;
  generated: number;
  reused: number;
  tokens: number | null;
  cost: number | null;
  duration_ms: number;
  averageMs: number | null;
  error: string | null;
  indexed_at: string | null;
  cleanup: number;
  busy?: boolean;
}
interface Snapshot {
  jobs: Job[];
  eligible?: { batch_id: string }[];
  checks: Partial<Record<EmbeddingModel, Receipt>>;
  retiredCleanup?: { retained: number; failed: number };
}
const money = (n: number | null) =>
  n === null ? "Unavailable" : "$" + n.toFixed(8);
const msg = (e: unknown) =>
  e instanceof Error ? e.message : "Indexing service unavailable.";
export function IndexConfirmation({
  quote,
  busy,
  cancel,
  confirm,
}: {
  quote: Quote;
  busy: boolean;
  cancel: () => void;
  confirm: () => void;
}) {
  return (
    <Dialog
      open
      onClose={busy ? undefined : cancel}
      aria-labelledby="index-confirm"
    >
      <DialogTitle id="index-confirm">Confirm indexing</DialogTitle>
      <DialogContent>
        <Stack spacing={1}>
          <Typography>
            {quote.documents.map((x) => x.title).join(", ")}
          </Typography>
          <Typography>
            {quote.strategy} · OpenAI · {quote.model} ·{" "}
            {embeddingModels[quote.model].dimensions} dimensions
          </Typography>
          <Typography>{quote.collection}</Typography>
          <Typography>
            {quote.total} chunks · {quote.reusable} reusable · {quote.required}{" "}
            new embeddings
          </Typography>
          <Typography>
            {quote.tokens} estimated input tokens · {money(quote.cost)}{" "}
            estimated USD
          </Typography>
          <Typography variant="body2">
            Confirmation sends uncached chunk text to OpenAI. After
            verification, superseded points owned by these documents may be
            removed.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={cancel}>
          Cancel
        </Button>
        <Button disabled={busy} variant="contained" onClick={confirm}>
          Confirm indexing
        </Button>
      </DialogActions>
    </Dialog>
  );
}
export function IndexResults({
  jobs,
  names = {},
}: {
  jobs: Job[];
  names?: Record<string, string>;
}) {
  return (
    <Stack spacing={1}>
      {jobs.map((j) => (
        <Box key={j.id}>
          <Typography variant="subtitle2">
            {names[j.batch_id] && names[j.batch_id] + " · "}
            {j.status} · {j.verified}/{j.expected} verified · {j.uploaded}{" "}
            uploaded
          </Typography>
          {working(j.status) && <LinearProgress aria-label={j.status} />}
          <Typography variant="caption" display="block">
            {j.requests} API requests · {j.generated} generated · {j.reused}{" "}
            reused · {j.tokens ?? "Unavailable"} reported input tokens ·{" "}
            {money(j.cost)} estimated · {j.duration_ms} ms total ·{" "}
            {j.averageMs === null ? "—" : Math.round(j.averageMs)} ms/request
            {j.indexed_at && " · Indexed " + j.indexed_at}
          </Typography>
          {j.error && <Alert severity="warning">{j.error}</Alert>}
        </Box>
      ))}
    </Stack>
  );
}
export function IndexPanel({
  batches,
  docIds,
  strategy,
  comparison,
  selectedModel,
  onModelChange,
}: {
  batches: ChunkBatch[];
  docIds: string[];
  strategy: Strategy;
  comparison: boolean;
  selectedModel?: EmbeddingModel;
  onModelChange?: (model: EmbeddingModel) => void;
}) {
  const [localModel, setLocalModel] = useState<EmbeddingModel>(
      defaultEmbeddingModel,
    ),
    [models, setModels] = useState<string[]>(),
    [state, setState] = useState<Snapshot>({ jobs: [], checks: {} }),
    [estimate, setEstimate] = useState<Quote>(),
    [quote, setQuote] = useState<Quote>(),
    [connectionCheck, setConnectionCheck] = useState(0),
    [connection, setConnection] = useState<{ ok: boolean; label: string }>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const model = selectedModel ?? localModel;
  const actionInFlight = useRef(false);
  const setModel = onModelChange ?? setLocalModel;
  const scoped = state.jobs.filter((j) => docIds.includes(j.document_id)),
    selected = scoped.filter(
      (j) => j.strategy === strategy && j.model === model,
    );
  const active = state.jobs.some((j) => j.busy || working(j.status)),
    eligible = batches.filter(
      (b) =>
        b.active &&
        b.strategy === strategy &&
        b.integrity === "Passed" &&
        b.status === "Approved",
    );
  const selection = eligible
      .map((b) => b.batch_id)
      .sort()
      .join(","),
    version = state.jobs
      .map((j) => [j.id, j.status, j.generated, j.verified].join("/"))
      .join(",");
  const refresh = useCallback(
    async () => setState(await indexRequest<Snapshot>()),
    [],
  );
  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const snapshot = await indexRequest<Snapshot>();
        if (mounted) setState(snapshot);
      } catch (e) {
        if (mounted) setError(msg(e));
      }
      if (mounted) timer = setTimeout(poll, active ? 400 : 5000);
    }
    void poll();
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [active]);
  useEffect(() => {
    const controller = new AbortController();
    setQuote(undefined);
    setEstimate(undefined);
    setError("");
    if (selection && !comparison)
      indexRequest<Quote>(
        "/estimate",
        { model, strategy, batches: selection.split(",") },
        controller.signal,
      )
        .then(setEstimate)
        .catch((e) => {
          if (!controller.signal.aborted) setError(msg(e));
        });
    return () => controller.abort();
  }, [selection, strategy, model, comparison, version]);
  useEffect(() => {
    const ctrl = new AbortController();
    setConnection(undefined);
    if (!comparison)
      indexRequest<{ name: string; points: number }>(
        "/connection",
        { strategy, model },
        ctrl.signal,
      )
        .then((r) =>
          setConnection({
            ok: true,
            label: "Connected · " + r.points + " collection points",
          }),
        )
        .catch((e) => {
          if (!ctrl.signal.aborted) setConnection({ ok: false, label: msg(e) });
        });
    return () => ctrl.abort();
  }, [model, strategy, comparison, version, connectionCheck]);
  async function action(fn: () => Promise<void>) {
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError(msg(e));
      // A failed remote operation still persists a recoverable partial result.
      try {
        await refresh();
      } catch {
        /* Keep the original actionable error. */
      }
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }
  const tools = (
    <Stack direction="row" gap={1} flexWrap="wrap">
      <Button
        disabled={busy || active || !docIds.length}
        aria-busy={busy || active}
        onClick={() => {
          if (
            window.confirm(
              "Reconcile indexes for the selected documents and strategies? Remove obsolete owned points and restore approved points using cached embeddings only. Missing embeddings require explicit generation. No provider requests will be made.",
            )
          )
            void action(async () => {
              await indexRequest("/reconcile", {
                confirm: true,
                documents: docIds,
                ...(comparison ? {} : { strategy }),
              });
            });
        }}
      >
        Reconcile stored indexes
      </Button>
      {Boolean(state.retiredCleanup?.retained) && (
        <Typography variant="caption">
          Retained cleanup receipts can be retried after delayed remote writes.
        </Typography>
      )}
      {state.jobs.some((j) => j.cleanup) && (
        <Typography color="warning.dark">Point cleanup pending.</Typography>
      )}
      {(state.jobs.some((j) => j.cleanup) ||
        Boolean(state.retiredCleanup?.retained)) && (
        <Button
          color="warning"
          disabled={busy || active}
          onClick={() => {
            if (
              window.confirm(
                "Remove only the recorded superseded or deleted document points?",
              )
            )
              void action(async () => {
                await indexRequest("/cleanup", { confirm: true });
              });
          }}
        >
          Retry confirmed cleanup
        </Button>
      )}
    </Stack>
  );
  if (comparison)
    return (
      <KnowledgeCard title="Vector indexes">
        <TableContainer>
          <Table size="small" aria-label="Index comparison">
            <TableHead>
              <TableRow>
                {["Metric", ...strategies].map((t) => (
                  <TableCell key={t}>{t}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {(() => {
                const cols = strategies.map((s) => {
                  const bs = batches.filter(
                      (b) => b.active && b.strategy === s,
                    ),
                    js = scoped.filter((j) => j.strategy === s),
                    current = js.filter((j) =>
                      bs.some((b) => b.batch_id === j.batch_id),
                    ),
                    total = bs.reduce((n, b) => n + (b.summary?.count ?? 0), 0),
                    indexed = current
                      .filter((j) => j.status === "Indexed")
                      .reduce((n, j) => n + j.verified, 0);
                  return [
                    total,
                    bs
                      .filter((b) => b.status === "Approved")
                      .reduce((n, b) => n + (b.summary?.count ?? 0), 0),
                    indexed,
                    total - indexed,
                    current
                      .filter((j) =>
                        ["Failed", "Partially Indexed"].includes(j.status),
                      )
                      .reduce((n, j) => n + j.expected - j.verified, 0),
                    js
                      .filter((j) => j.status === "Outdated")
                      .reduce((n, j) => n + j.expected, 0),
                    [
                      ...new Set(
                        current.map((j) => j.model + " · " + j.dimensions),
                      ),
                    ].join(", ") || "—",
                    js.some((j) => j.tokens === null)
                      ? "Unavailable"
                      : js.reduce((n, j) => n + (j.tokens ?? 0), 0),
                    money(
                      js.some((j) => j.cost === null)
                        ? null
                        : js.reduce((n, j) => n + (j.cost ?? 0), 0),
                    ),
                    js.reduce((n, j) => n + j.duration_ms, 0) + " ms",
                    collections[s],
                    [...new Set(js.map((j) => j.status))].join(", ") ||
                      "Not Indexed",
                  ];
                });
                return [
                  "Total chunks",
                  "Approved",
                  "Indexed",
                  "Pending indexing",
                  "Failed / incomplete",
                  "Outdated",
                  "Model · dimensions",
                  "Reported input tokens",
                  "Estimated cost from usage (USD)",
                  "Total indexing time",
                  "Collection",
                  "Status",
                ].map((label, i) => (
                  <TableRow key={label}>
                    <TableCell>{label}</TableCell>
                    {cols.map((c, k) => (
                      <TableCell key={k}>{c[i]}</TableCell>
                    ))}
                  </TableRow>
                ));
              })()}
            </TableBody>
          </Table>
        </TableContainer>
        {tools}
        {error && <Alert severity="error">{error}</Alert>}
        <Box component="details">
          <Box component="summary">Indexing history</Box>
          <IndexResults
            jobs={scoped}
            names={Object.fromEntries(
              batches.map((b) => [b.batch_id, b.file_name]),
            )}
          />
        </Box>
      </KnowledgeCard>
    );
  const receipt = state.checks[model];
  return (
    <KnowledgeCard title="Embeddings and indexing">
      <Stack spacing={1.5}>
        <TextField
          select
          value="openai"
          label="Embedding provider"
          sx={{ maxWidth: 350 }}
        >
          <MenuItem value="openai">OpenAI</MenuItem>
        </TextField>
        <TextField
          select
          value={model}
          label="Embedding model"
          sx={{ maxWidth: 350 }}
          onChange={(e) => setModel(e.target.value as EmbeddingModel)}
        >
          {Object.keys(embeddingModels).map((m) => (
            <MenuItem
              key={m}
              value={m}
              disabled={!!models && !models.includes(m)}
            >
              {m}
            </MenuItem>
          ))}
        </TextField>
        <Typography variant="body2" role="status">
          {connection
            ? connection.ok
              ? receipt
                ? "Connected"
                : "Verification required"
              : "Connection failed"
            : "Checking connection…"}
        </Typography>
        {connection && !connection.ok && (
          <Button
            sx={{ alignSelf: "start" }}
            onClick={() => setConnectionCheck((n) => n + 1)}
          >
            Retry connection
          </Button>
        )}
        {!receipt && (
          <Button
            sx={{ alignSelf: "start" }}
            disabled={busy || (!!models && !models.includes(model))}
            onClick={() =>
              void action(async () => {
                await indexRequest("/verify", { model, confirm: true });
              })
            }
          >
            Test embedding connection
          </Button>
        )}
        <Button
          variant="contained"
          sx={{ alignSelf: "start" }}
          disabled={
            !estimate ||
            !connection?.ok ||
            !receipt ||
            busy ||
            active ||
            estimate.total === estimate.indexed
          }
          onClick={() =>
            void action(async () =>
              setQuote(
                await indexRequest<Quote>("/quote", {
                  strategy,
                  model,
                  batches: selection.split(","),
                }),
              ),
            )
          }
        >
          Generate Embeddings &amp; Index
        </Button>
        <Typography variant="body2" color="text.secondary">
          {active
            ? "Indexing already in progress."
            : !eligible.length
              ? "Chunk approval required."
              : !connection?.ok
                ? "Qdrant connection required."
                : !receipt
                  ? "Embedding connection verification required."
                  : !estimate
                    ? "Preparing indexing estimate."
                    : estimate.total === estimate.indexed
                      ? "All selected chunks are already indexed."
                      : "Review the estimate before confirming indexing."}
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <IndexResults jobs={selected} />
        <Box component="details">
          <Box component="summary">Technical maintenance</Box>
          <Button
            disabled={busy}
            onClick={() =>
              void action(async () =>
                setModels(
                  (await indexRequest<{ models: string[] }>("/discover", {}))
                    .models,
                ),
              )
            }
          >
            Discover models
          </Button>
          {models && (
            <Typography variant="caption">
              Discovered · {models.join(", ") || "None"}
            </Typography>
          )}
          {tools}
        </Box>
        {quote && (
          <IndexConfirmation
            quote={quote}
            busy={busy}
            cancel={() => setQuote(undefined)}
            confirm={() =>
              void action(async () => {
                const ticket = quote.ticket;
                setQuote(undefined);
                await indexRequest("/confirm", { confirm: true, ticket });
              })
            }
          />
        )}
      </Stack>
    </KnowledgeCard>
  );
}
