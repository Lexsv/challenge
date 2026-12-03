import { useState } from "react";
import { JsonView } from "./json-view";
import { ExecutionTable } from "./knowledge-execution-table";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import {
  retrievalModeLabel,
  type HybridCandidate,
  type RagQuestion,
  type RagStats,
  type RetrievalMode,
} from "./knowledge-rag-config";

export type HistoryCandidate = Partial<HybridCandidate> & {
  chunk_id: string;
  accepted?: boolean | null;
  rejection_reason?: string | null;
};
export type ProviderSnapshot = {
  provider: string;
  model: string;
  body: unknown;
  status?: number;
  representation?: string;
};
export type HistoryRecord = {
  id: string;
  started_at: number;
  finished_at?: number | null;
  status: string;
  request: Omit<Partial<RagQuestion>, "retrievalMode" | "strategy"> & {
    question: string;
    enabled: boolean;
    retrievalMode?: RetrievalMode | null;
    strategy?: RagQuestion["strategy"] | null;
  };
  result?: null | {
    answer?: string | null;
    error?: string | null;
    warning?: string | null;
    detail?: string | null;
    providerRequest?: ProviderSnapshot | null;
    providerResponse?: ProviderSnapshot | null;
    candidates?: HistoryCandidate[] | null;
    sources?: HistoryCandidate[];
    stats?: Partial<RagStats> & {
      contextIncluded?: number | null;
      rawCandidateCount?: number | null;
      rawCandidates?: HistoryCandidate[] | null;
      totalLlmTokens?: number | null;
      tokenUsageSource?: string | null;
      embeddingTokenSource?: string | null;
      providerCost?: number | null;
      providerCostEstimated?: boolean | null;
      currency?: string | null;
    };
  };
};
const number = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString(undefined, { maximumFractionDigits: 8 })
    : "Unavailable";
export function historicalCandidates(
  record: HistoryRecord,
): HistoryCandidate[] {
  const result = record.result;
  if (result?.candidates) return result.candidates;
  if (result?.stats?.hybrid) return result.stats.hybrid.candidates;
  const sources = new Map(result?.sources?.map((s) => [s.chunk_id, s]) ?? []);
  const raw = result?.stats?.rawCandidates;
  return raw?.length
    ? raw.map((candidate) => ({
        ...sources.get(candidate.chunk_id),
        ...candidate,
      }))
    : (result?.sources ?? []);
}
export function SnapshotJson({
  title,
  snapshot,
}: {
  title: string;
  snapshot?: ProviderSnapshot | null;
}) {
  const [notice, setNotice] = useState("");
  const json = snapshot ? JSON.stringify(snapshot, null, 2) : null;
  return (
    <Box
      component="details"
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        p: 1,
        minWidth: 0,
        maxWidth: "100%",
      }}
    >
      <Box component="summary" sx={{ cursor: "pointer", fontWeight: 600 }}>
        {title}
      </Box>
      {json ? (
        <>
          <Typography variant="caption">
            {snapshot?.representation === "stream-collected"
              ? "Collected streaming response"
              : "Captured JSON body (authentication data redacted)"}
          </Typography>
          <Button
            size="small"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(json);
                setNotice("JSON copied.");
              } catch {
                setNotice(
                  "Could not copy JSON. Select and copy the text below.",
                );
              }
            }}
          >
            Copy JSON
          </Button>
          {notice && (
            <Typography role="status" variant="caption">
              {notice}
            </Typography>
          )}
          <JsonView value={snapshot} editor />
        </>
      ) : (
        <Typography variant="body2" color="text.secondary">
          Unavailable — no captured payload was recorded for this execution.
        </Typography>
      )}
    </Box>
  );
}
export function HistoryExecutionDetails({ record }: { record: HistoryRecord }) {
  const { request: q, result: r } = record,
    s = r?.stats,
    mode = q.retrievalMode ?? "vector";
  const warning = r?.warning ?? s?.hybrid?.warning;
  const total =
    s?.totalLlmTokens ??
    (s?.inputTokens != null && s?.outputTokens != null
      ? s.inputTokens + s.outputTokens
      : null);
  const configuration = [
    { label: "Provider", value: q.provider ?? "Unavailable" },
    { label: "Model", value: q.model ?? "Unavailable" },
    { label: "Retrieval mode", value: retrievalModeLabel(q) },
    {
      label: "Chunking strategy",
      value: q.enabled ? (q.strategy ?? "Unavailable") : "—",
    },
    ...(q.enabled
      ? mode === "hybrid"
        ? [
            { label: "Vector Top K", value: number(q.vectorTopK) },
            { label: "Lexical Top K", value: number(q.lexicalTopK) },
            { label: "Final Top K", value: number(q.finalTopK) },
          ]
        : [
            {
              label: mode === "lexical" ? "Lexical Top K" : "Vector Top K",
              value: number(q.topK),
            },
          ]
      : []),
    ...(q.enabled && mode !== "lexical"
      ? [
          {
            label: "Similarity threshold",
            value:
              q.threshold === undefined
                ? "Unavailable"
                : q.threshold === null
                  ? "Disabled"
                  : number(q.threshold),
          },
        ]
      : []),
  ];
  const usage = [
    { label: "Input tokens", value: number(s?.inputTokens) },
    { label: "Output tokens", value: number(s?.outputTokens) },
    { label: "Total tokens", value: number(total) },
    { label: "Query embedding tokens", value: number(s?.embeddingTokens) },
    {
      label: "Usage reporting source",
      value:
        s?.tokenUsageSource ??
        (s?.inputTokens != null || s?.outputTokens != null
          ? "provider-reported"
          : "Unavailable"),
      note: s?.embeddingTokenSource
        ? `Query embedding: ${s.embeddingTokenSource}`
        : undefined,
    },
  ];
  const performance = [
    {
      label: "Execution duration",
      value: s?.totalMs == null ? "Unavailable" : `${number(s.totalMs)} ms`,
    },
    {
      label:
        s?.totalCost != null
          ? "Estimated cost"
          : s?.providerCost != null && s.providerCostEstimated === false
            ? "Reported cost"
            : s?.providerCost != null && s.providerCostEstimated == null
              ? "Cost"
              : "Estimated cost",
      value:
        s?.totalCost != null
          ? `${number(s.totalCost)} ${s.currency ?? "USD"}`
          : number(s?.providerCost),
      note:
        s?.totalCost != null && s?.providerCost != null
          ? `${s.providerCostEstimated === true ? "Estimated" : s.providerCostEstimated === false ? "Reported" : "Recorded"} provider cost: ${number(s.providerCost)}`
          : undefined,
    },
    {
      label: "Retrieved candidate count",
      value: number(
        s?.hybrid?.uniqueMergedCount ??
          s?.rawCandidateCount ??
          s?.retrieved ??
          (r?.candidates ? historicalCandidates(record).length : null),
      ),
    },
    { label: "Final context chunk count", value: number(s?.contextIncluded) },
  ];
  return (
    <Stack
      spacing={1}
      sx={{
        p: 1,
        minWidth: 0,
        width: "100%",
        maxWidth: "calc(100cqw - 32px)",
        boxSizing: "border-box",
        overflowWrap: "anywhere",
      }}
    >
      <Typography variant="subtitle2">Execution details</Typography>
      {r?.error && <Alert severity="error">{r.error}</Alert>}
      {warning && <Alert severity="warning">{warning}</Alert>}
      {r?.detail && <Typography variant="body2">{r.detail}</Typography>}
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: 1.5,
        }}
      >
        <ExecutionTable title="Configuration" rows={configuration} />
        <ExecutionTable title="Token Usage" rows={usage} />
        <ExecutionTable title="Performance & Retrieval" rows={performance} />
      </Box>
      <SnapshotJson title="Request JSON" snapshot={r?.providerRequest} />
      <SnapshotJson title="Response JSON" snapshot={r?.providerResponse} />
    </Stack>
  );
}
