import { useEffect, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Pagination,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import ExpandMore from "@mui/icons-material/ExpandMore";
import LayersOutlined from "@mui/icons-material/LayersOutlined";
import { KnowledgeCard } from "./knowledge-base-common";
import { settingsLabel } from "./knowledge-stored-comparison";
import {
  chunkPageSize,
  type ChunkBatch,
  type StoredChunk,
  type BatchStatus,
} from "./knowledge-chunk-config";
import { chunkRequest } from "./knowledge-api";
export const workingBatch = (s: BatchStatus) =>
  s === "Generating" || s === "Analyzing" || s === "Validating";
export function ChunkDetails({ chunk: c }: { chunk: StoredChunk }) {
  const info = {
    "Chunk ID": c.chunk_id,
    "Document ID": c.document_id,
    "Batch ID": c.batch_id,
    Source: c.source,
    Title: c.title,
    "File name": c.file_name,
    Section: c.section ?? "Unavailable",
    Strategy: c.chunking_strategy,
    "Chunk index (zero-based)": c.chunk_index,
    "Normalized offsets": "[" + c.start_offset + ", " + c.end_offset + ")",
    "Character count": c.character_count,
    "Actual overlap": c.actual_overlap,
    Pages: c.page_references.join(", ") || "Unavailable",
    "SHA-256": c.content_hash,
    Created: c.created_at,
  };
  return (
    <Stack spacing={1.25}>
      <Box
        component="pre"
        tabIndex={0}
        sx={{
          m: 0,
          p: 1.5,
          bgcolor: "background.default",
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          maxHeight: 320,
          overflow: "auto",
        }}
      >
        {c.text}
      </Box>
      <Box
        component="dl"
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(6em,auto) minmax(0,1fr)",
          gap: 0.5,
          fontSize: 13,
          m: 0,
          "& dd": { m: 0, overflowWrap: "anywhere" },
        }}
      >
        {Object.entries(info).map(([k, v]) => (
          <div key={k} style={{ display: "contents" }}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </Box>
      {(["structural", "context"] as const).map((k) => (
        <Box key={k}>
          <Typography variant="subtitle2">
            {k === "structural" ? "Structural warnings" : "Context warnings"}
          </Typography>
          {c[k].length ? (
            c[k].map((w) => (
              <Typography variant="body2" key={w.category + w.position}>
                {w.category} · {w.confidence} · offset {w.position}.{" "}
                {w.explanation}
              </Typography>
            ))
          ) : (
            <Typography variant="body2">
              None detected by applicable rules.
            </Typography>
          )}
        </Box>
      ))}
      {c.duplicate_group && (
        <Alert severity="warning" sx={{ overflowWrap: "anywhere" }}>
          Exact duplicate group · {c.duplicate_group}
        </Alert>
      )}
    </Stack>
  );
}
function BatchInspector({
  b,
  approve,
  busy,
  revision,
}: {
  b: ChunkBatch;
  approve: (id: string) => void;
  busy: boolean;
  revision: string;
}) {
  const [page, setPage] = useState(1),
    [rows, setRows] = useState<StoredChunk[]>([]),
    [error, setError] = useState(""),
    [reload, setReload] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setRows([]);
    setError("");
    chunkRequest<{ chunks: StoredChunk[] }>(
      "/" + b.batch_id + "?page=" + page,
      undefined,
      ctrl.signal,
    )
      .then((r) => {
        if (!ctrl.signal.aborted) setRows(r.chunks);
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message);
      });
    return () => ctrl.abort();
  }, [b.batch_id, page, revision, reload]);
  const stats = b.summary!;
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
        <Chip
          label={b.status}
          color={b.status === "Approved" ? "success" : "default"}
        />
        <Typography variant="body2">
          {stats.count} chunks · Integrity {b.integrity}
        </Typography>
      </Stack>
      <Typography variant="body2">
        {settingsLabel(b)}
        <br />
        Generated {b.completed_at}
        {b.approved_at && " · Approved " + b.approved_at}
      </Typography>
      <Typography variant="body2">
        {stats.structuralAffected} chunks with structural warnings ·{" "}
        {stats.contextAffected} with context warnings · {b.duplicates} exact
        duplicate occurrences
      </Typography>
      <Button
        variant="outlined"
        sx={{ alignSelf: "start" }}
        disabled={
          busy || b.status !== "Pending Approval" || b.integrity !== "Passed"
        }
        onClick={() => approve(b.batch_id)}
      >
        Approve chunks
      </Button>
      {error && (
        <Alert
          severity="error"
          action={
            <Button onClick={() => setReload((n) => n + 1)}>Retry</Button>
          }
        >
          {error}
        </Alert>
      )}
      {rows.map((c) => (
        <Accordion
          key={c.chunk_id}
          disableGutters
          variant="outlined"
          slotProps={{ transition: { unmountOnExit: true } }}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack spacing={0.4}>
              <Typography variant="subtitle2">
                Chunk {c.chunk_index + 1} · {c.section ?? c.file_name}
              </Typography>
              <Typography variant="caption">
                {c.start_offset}–{c.end_offset} · {c.character_count} characters
                · {c.actual_overlap} overlap
              </Typography>
              <Typography
                variant="caption"
                color={
                  c.structural.length || c.context.length || c.duplicate_group
                    ? "warning.dark"
                    : "text.secondary"
                }
              >
                {c.structural.length} structural · {c.context.length} context
                {c.duplicate_group ? " · Exact duplicate" : ""}
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <ChunkDetails chunk={c} />
          </AccordionDetails>
        </Accordion>
      ))}
      {stats.count > chunkPageSize && (
        <Pagination
          size="small"
          count={Math.ceil(stats.count / chunkPageSize)}
          page={page}
          onChange={(_, v) => setPage(v)}
        />
      )}
    </Stack>
  );
}
export function StoredChunks({
  batches,
  approve,
  retry,
  busy,
  revision,
  ready,
}: {
  batches: ChunkBatch[];
  retry: (b: ChunkBatch) => void;
  approve: (id: string) => void;
  busy: boolean;
  revision: string;
  ready: number;
}) {
  const active = batches.filter((b) => b.active),
    [chosen, setChosen] = useState("");
  const selected = active.find((b) => b.document_id === chosen) ?? active[0];
  return (
    <KnowledgeCard title="Chunks" icon={<LayersOutlined />}>
      <Stack spacing={1.5}>
        {batches
          .filter((b) => !b.active)
          .map((b) => (
            <Alert
              key={b.batch_id}
              severity={b.error ? "error" : "info"}
              action={
                b.status === "Failed" ? (
                  <Button disabled={busy} onClick={() => retry(b)}>
                    Retry generation
                  </Button>
                ) : undefined
              }
            >
              {b.file_name} · {b.status}
              {b.error && " · " + b.error}
            </Alert>
          ))}
        {!active.length && (
          <Typography>
            {ready
              ? "Not generated. Generate chunks for the selected Ready documents."
              : "Select or add a Ready document to generate chunks."}
          </Typography>
        )}
        {ready>active.length && active.length>0 && <Typography variant="body2">{ready-active.length} ready documents in this scope have no active batch for this strategy.</Typography>}
        {active.length > 1 && (
          <TextField
            select
            label="Inspect batch"
            value={selected.document_id}
            onChange={(e) => setChosen(e.target.value)}
          >
            {active.map((b) => (
              <MenuItem key={b.batch_id} value={b.document_id}>
                {b.file_name} · {b.summary?.count} chunks
              </MenuItem>
            ))}
          </TextField>
        )}
        {selected && (
          <BatchInspector
            key={selected.batch_id}
            b={selected}
            approve={approve}
            busy={busy}
            revision={revision}
          />
        )}
      </Stack>
    </KnowledgeCard>
  );
}
