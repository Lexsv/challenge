import {
  Alert,
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { ComparisonChart } from "./knowledge-base-comparison";
import { compareBatches } from "./knowledge-comparison-data";
import {
  strategies,
  structuralMetrics,
  contextMetrics,
  type ChunkBatch,
  type QualityMetric,
} from "./knowledge-chunk-config";
export const settingsLabel = (b: ChunkBatch) =>
  b.settings.size +
  " characters · " +
  b.settings.overlap +
  " overlap · " +
  b.settings.maxInput +
  " max" +
  (b.settings.separators ? " · " + b.settings.separators : "");
export function StoredComparison({ batches }: { batches: ChunkBatch[] }) {
  const { summaries, mismatchedSources, differentSettings } =
    compareBatches(batches);
  if (!summaries.some((s) => s.count))
    return (
      <Alert severity="info">
        Generate a batch in Chunks to compare the strategies.
      </Alert>
    );
  type S = (typeof summaries)[number];
  type V = string | number | null;
  const row = (label: string, read: (s: S) => V) => ({
    label,
    values: summaries.map((s) => (s.count ? read(s) : null)),
  });
  const metric = (key: QualityMetric) =>
    row(key, (s) => {
      const m = s.metrics.get(key);
      return !m
        ? "Unsupported"
        : m.supported === s.rows.length
          ? m.value
          : m.value +
            " (" +
            m.supported +
            "/" +
            s.rows.length +
            " documents assessed)";
    });
  const percent = (n: number, total: number) =>
    n + " (" + ((100 * n) / total).toFixed(1) + "%)";
  const rows = [
    row("Total chunks", (s) => s.count),
    row("Minimum size", (s) => s.min),
    row("Average size", (s) => s.avg),
    row("Maximum size", (s) => s.max),
    ...structuralMetrics.map(metric),
    ...contextMetrics.map(metric),
    row("Chunks with structural warnings", (s) =>
      percent(s.structural, s.count),
    ),
    row("Chunks with context warnings", (s) => percent(s.context, s.count)),
    row("Exact duplicate occurrences", (s) => s.duplicates),
    row("Integrity validation", (s) => s.integrity),
  ];
  const grid = {
    display: "grid",
    gridTemplateColumns: { xs: "1fr", sm: "repeat(2,minmax(0,1fr))" },
    gap: 2,
  };
  return (
    <Stack spacing={2}>
      {mismatchedSources && (
        <Alert severity="warning">
          The strategies cover different documents or normalized sources.
          Generate both for the same selection before comparing totals.
        </Alert>
      )}
      {differentSettings && (
        <Alert severity="warning">
          Generation settings differ across these batches. Size and warning
          rates may not be directly comparable.
        </Alert>
      )}
      <Box sx={grid}>
        {summaries.map((s, i) => (
          <Paper
            key={i}
            variant="outlined"
            sx={{
              p: 2,
              borderTop: 3,
              borderTopColor: i ? "success.main" : "primary.main",
            }}
          >
            <Typography variant="h6">{strategies[i]}</Typography>
            <Typography variant="h4">{s.count || "—"}</Typography>
            <Typography variant="body2">
              {s.count
                ? "chunks · " + s.rows.length + " documents"
                : "Not generated"}
            </Typography>
            {Array.from(new Set(s.rows.map(settingsLabel))).map((label) => (
              <Typography key={label} variant="caption" display="block">
                {label}
              </Typography>
            ))}
          </Paper>
        ))}
      </Box>
      <Box sx={grid}>
        <ComparisonChart
          title="Chunk count"
          rows={[
            {
              label: "Total chunks",
              values: summaries.map((s) => s.count || null),
            },
          ]}
        />
        <ComparisonChart
          title="Size distribution"
          rows={[
            "1–300 characters",
            "301–500 characters",
            "501+ characters",
          ].map((label, i) => ({
            label,
            values: summaries.map((s) => (s.count ? s.distribution[i] : null)),
          }))}
        />
        <ComparisonChart
          title="Structural violations"
          rows={structuralMetrics.map((label) => ({
            label,
            values: summaries.map((s) => s.metrics.get(label)?.value ?? null),
          }))}
        />
        <ComparisonChart
          title="Context loss"
          rows={contextMetrics.map((label) => ({
            label,
            values: summaries.map((s) => s.metrics.get(label)?.value ?? null),
          }))}
        />
      </Box>
      <Paper variant="outlined" sx={{ minWidth: 0 }}>
        <Typography variant="h6" p={2}>
          Detailed comparison
        </Typography>
        <Typography px={2} variant="body2">
          Structural totals count distinct source boundaries per document and
          category. Context totals count affected chunks.
        </Typography>
        <TableContainer>
          <Table size="small" aria-label="Detailed comparison">
            <TableHead>
              <TableRow>
                {["Metric", ...strategies].map((x) => (
                  <TableCell key={x}>{x}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.label}>
                  <TableCell>{r.label}</TableCell>
                  {r.values.map((v, i) => (
                    <TableCell key={i}>{v ?? "—"}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}
