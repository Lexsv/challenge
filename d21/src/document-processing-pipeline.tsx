import { useState } from "react";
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
import { FileIcon } from "./knowledge-document-picker";
import {
  indexing,
  lifecycle,
  type IndexState,
} from "./knowledge-document-state";
import {
  strategies,
  type ChunkBatch,
  type Strategy,
} from "./knowledge-chunk-config";
import type { DocumentRecord } from "./knowledge-ingestion";

type Props = {
  docs: DocumentRecord[];
  batches: ChunkBatch[];
  index: IndexState;
  busy: boolean;
  inspect: (id: string, strategy: Strategy) => void;
  generate: (id: string, strategy: Strategy) => void;
};
export function DocumentProcessingPipeline({
  docs,
  batches,
  index,
  busy,
  inspect,
  generate,
}: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All Pending Documents");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | false>(false);
  const pending = docs.filter((d) =>
    strategies.some((s) => {
      const item = lifecycle(d, s, batches, index);
      return (
        !item.available ||
        ["Generating", "Analyzing", "Validating", "Failed"].includes(
          item.stage ?? "",
        ) ||
        !!item.error
      );
    }),
  );
  const filtered = pending.filter((d) => {
    const states = strategies.map((s) => lifecycle(d, s, batches, index));
    const working = states.some(
      (x) =>
        (x.state === "Indexing" || indexing(x.state)) ||
        ["Generating", "Analyzing", "Validating"].includes(x.stage ?? ""),
    );
    const failed =
      d.processing_status === "Failed" ||
      states.some(
        (x) =>
          !!x.error || x.state === "Failed" || x.state === "Partially Indexed",
      );
    return (
      d.file_name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === "All Pending Documents" ||
        (filter === "Awaiting Chunking" && states.some((x) => x.missing)) ||
        (filter === "Awaiting Approval" &&
          states.some((x) => x.state === "Chunked")) ||
        (filter === "Awaiting Indexing" &&
          states.some((x) => ["Approved", "Outdated"].includes(x.state))) ||
        (filter === "Processing" && working) ||
        (filter === "Failed" && failed))
    );
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pages);
  return (
    <Box component="section" aria-label="Processing Pipeline">
      <Typography variant="h6" sx={{ mb: 1 }}>
        Processing Pipeline
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} gap={1} mb={1}>
        <TextField
          size="small"
          label="Search documents"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <TextField
          select
          size="small"
          label="Processing status"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
          sx={{ minWidth: 200 }}
        >
          {[
            "All Pending Documents",
            "Awaiting Chunking",
            "Awaiting Approval",
            "Awaiting Indexing",
            "Processing",
            "Failed",
          ].map((f) => (
            <MenuItem key={f} value={f}>
              {f}
            </MenuItem>
          ))}
        </TextField>
        <Typography variant="body2" alignSelf="center">
          {pending.length} pending documents
        </Typography>
      </Stack>
      {!filtered.length && (
        <Alert severity="info">
          {pending.length
            ? "No pending documents match these filters."
            : "All documents are ready for search."}
        </Alert>
      )}
      {filtered.slice((currentPage - 1) * 10, currentPage * 10).map((d) => (
        <Accordion
          key={d.document_id}
          expanded={expanded === d.document_id}
          onChange={(_, on) => setExpanded(on ? d.document_id : false)}
          disableGutters
          variant="outlined"
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
              <FileIcon doc={d} />
              <Typography>{d.file_name}</Typography>
              <Chip
                size="small"
                label={"Preparation · " + d.processing_status}
              />
              {strategies.map((s) => (
                <Chip
                  key={s}
                  size="small"
                  label={s + " · " + lifecycle(d, s, batches, index).state}
                />
              ))}
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Stack spacing={1}>
              {strategies.map((s) => {
                const item = lifecycle(d, s, batches, index),
                  count = item.batch?.summary?.count ?? 0,
                  approved = item.batch?.status === "Approved";
                return (
                  <Box
                    key={s}
                    sx={{
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 1,
                      p: 1.5,
                    }}
                  >
                    <Typography variant="subtitle2">{s}</Typography>
                    <Stack
                      direction={{ xs: "column", md: "row" }}
                      gap={1}
                      alignItems={{ md: "center" }}
                      flexWrap="wrap"
                    >
                      <Chip
                        size="small"
                        color={item.batch ? "success" : "default"}
                        label={
                          (item.batch ? "✓ " : "○ ") + "Chunked · " + count
                        }
                      />
                      <Chip
                        size="small"
                        color={approved ? "success" : "default"}
                        label={
                          (approved ? "✓ " : "○ ") +
                          "Approved · " +
                          (approved ? count : 0)
                        }
                      />
                      <Chip
                        size="small"
                        color={item.available ? "success" : "default"}
                        label={
                          (item.available ? "✓ " : "○ ") +
                          "Indexed · " +
                          item.state
                        }
                      />
                      <Chip
                        size="small"
                        color={item.available ? "success" : "default"}
                        label={
                          (item.available ? "✓ " : "○ ") + "Ready for Search"
                        }
                      />
                      {item.missing ? (
                        <Button
                          disabled={busy}
                          onClick={() => generate(d.document_id, s)}
                        >
                          Generate Chunks
                        </Button>
                      ) : !item.available ? (
                        <Button onClick={() => inspect(d.document_id, s)}>
                          {item.state === "Chunked"
                            ? "Review & Approve"
                            : "Inspect processing"}
                        </Button>
                      ) : null}
                    </Stack>
                    {item.error && (
                      <Alert severity="warning">{item.error}</Alert>
                    )}
                    {d.processing_status !== "Ready" && (
                      <Typography variant="caption">
                        Prepare the document before generating chunks.
                      </Typography>
                    )}
                  </Box>
                );
              })}
            </Stack>
          </AccordionDetails>
        </Accordion>
      ))}
      {pages > 1 && (
        <Pagination
          sx={{ mt: 1 }}
          page={currentPage}
          count={pages}
          onChange={(_, p) => setPage(p)}
        />
      )}
    </Box>
  );
}
