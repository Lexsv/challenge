import { ExecutionTable } from "./knowledge-execution-table";
import { DocumentPicker } from "./knowledge-document-picker";
import {
  emptyIndex,
  lifecycle,
  lexicalAvailable,
  type IndexState,
} from "./knowledge-document-state";
import type { DocumentRecord } from "./knowledge-ingestion";
import type { ChunkBatch } from "./knowledge-chunk-config";
import { useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  IconButton,
  Popover,
  Chip,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Stack,
  Switch,
  Slider,
  Tooltip,
  TextField,
  Typography,
} from "@mui/material";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import AddOutlined from "@mui/icons-material/AddOutlined";
import RemoveOutlined from "@mui/icons-material/RemoveOutlined";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import FormatQuoteOutlined from "@mui/icons-material/FormatQuoteOutlined";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import SegmentOutlined from "@mui/icons-material/SegmentOutlined";
import { KnowledgeCard, StrategyField } from "./knowledge-base-common";
import { type Strategy } from "./knowledge-chunk-config";
import {
  ragConfig,
  retrievalModeLabel,
  type RetrievalMode,
  type RagResult,
  type RagStats,
  type RagSource,
} from "./knowledge-rag-config";
import { answerRequest } from "./knowledge-api";
import type { ProviderRegistry } from "./provider-registry";

const metric = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value)
    ? String(value)
    : "Unavailable";
const time = (value: number | null | undefined) =>
  value == null ? "Unavailable" : `${metric(value)} ms`;
export function RequestStatistics({ s }: { s: RagStats }) {
  const mode = s.retrievalMode ?? "vector",
    embedding =
      s.embeddingModel != null ||
      s.embeddingTokens != null ||
      s.embeddingMs != null,
    conversational =
      s.llmMs != null || s.inputTokens != null || s.outputTokens != null;
  const configuration = [
    { label: "Conversational provider", value: s.provider ?? "Unavailable" },
    {
      label: "Conversational model",
      value: s.returnedModel ?? s.model ?? "Unavailable",
    },
    ...(embedding
      ? [{ label: "Embedding model", value: s.embeddingModel ?? "Unavailable" }]
      : []),
    { label: "Retrieval mode", value: retrievalModeLabel(s) },
    ...(s.enabled
      ? [
          { label: "Chunking strategy", value: s.strategy ?? "Unavailable" },
          ...(mode === "hybrid"
            ? [
                { label: "Vector Top K", value: metric(s.hybrid?.vectorTopK) },
                {
                  label: "Lexical Top K",
                  value: metric(s.hybrid?.lexicalTopK),
                },
                { label: "Final Top K", value: metric(s.hybrid?.finalTopK) },
              ]
            : [
                {
                  label: mode === "lexical" ? "Lexical Top K" : "Vector Top K",
                  value: metric(s.topK),
                },
              ]),
          ...(mode !== "lexical"
            ? [
                {
                  label: "Similarity threshold",
                  value:
                    s.threshold === null ? "Disabled" : metric(s.threshold),
                },
              ]
            : []),
        ]
      : []),
  ];
  const usage = [
    ...(embedding
      ? [
          {
            label: "Query embedding tokens",
            value: metric(s.embeddingTokens),
            note: s.embeddingTokenSource ?? undefined,
          },
        ]
      : []),
    ...(conversational
      ? [
          {
            label: "Conversational input tokens",
            value: metric(s.inputTokens),
          },
          {
            label: "Conversational output tokens",
            value: metric(s.outputTokens),
          },
          {
            label: "Total conversational tokens",
            value: metric(
              s.totalLlmTokens ??
                (s.inputTokens != null && s.outputTokens != null
                  ? s.inputTokens + s.outputTokens
                  : null),
            ),
          },
        ]
      : []),
    ...(embedding || conversational
      ? [
          {
            label: "Usage reporting source",
            value:
              s.tokenUsageSource ??
              (s.inputTokens != null || s.outputTokens != null
                ? "provider-reported"
                : !conversational
                  ? (s.embeddingTokenSource ?? "Unavailable")
                  : "Unavailable"),
          },
        ]
      : []),
  ];
  const retrieval = [
    {
      label: "Document scope",
      value:
        s.selectionMode === "all"
          ? "All eligible documents"
          : s.selectionMode === "selected"
            ? "Selected documents"
            : "Unavailable",
    },
    { label: "Eligible document count", value: metric(s.eligibleDocuments) },
    { label: "Selected document count", value: metric(s.selectedCount) },
    { label: "Retrieved chunk count", value: metric(s.retrieved) },
    { label: "Final context chunk count", value: metric(s.contextIncluded) },
    {
      label: "Distinct source document count",
      value: metric(s.distinctSources),
    },
    ...(s.hybrid
      ? Object.entries(s.hybrid.outcomes).map(([mechanism, outcome]) => ({
          label: `${mechanism === "vector" ? "Vector" : "BM25"} retrieval outcome`,
          value: outcome.status,
          note:
            outcome.candidateCount == null
              ? undefined
              : `${metric(outcome.candidateCount)} candidates`,
        }))
      : []),
  ];
  const performance = [
    ...(embedding
      ? [{ label: "Question embedding duration", value: time(s.embeddingMs) }]
      : []),
    ...(s.enabled
      ? [
          {
            label: "Search duration",
            value: time(s.retrievalMs),
            note: s.hybrid ? "Combined hybrid retrieval stage" : undefined,
          },
        ]
      : []),
    ...(conversational
      ? [{ label: "LLM request duration", value: time(s.llmMs) }]
      : []),
    { label: "Total execution duration", value: time(s.totalMs) },
    {
      label: "Estimated total cost",
      value:
        s.totalCost == null
          ? "Unavailable"
          : `${metric(s.totalCost)} ${s.currency ?? "USD"}`,
    },
  ];
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Request statistics
      </Typography>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: 1.5,
        }}
      >
        <ExecutionTable
          title="Configuration"
          rows={configuration}
          basis={200}
        />
        {!!usage.length && (
          <ExecutionTable title="Token Usage" rows={usage} basis={200} />
        )}
        {s.enabled && (
          <ExecutionTable title="Retrieval" rows={retrieval} basis={200} />
        )}
        <ExecutionTable title="Performance" rows={performance} basis={200} />
      </Box>
    </Box>
  );
}
export function chunkRetrievalDetails(source: RagSource, stats?: RagStats) {
  const candidate = stats?.hybrid?.candidates.find(
      (c) => c.chunk_id === source.chunk_id,
    ),
    raw = stats?.rawCandidates?.find((c) => c.chunk_id === source.chunk_id);
  const merged = !!stats?.hybrid || source.search_source === "hybrid";
  const validRank = (rank: number | null | undefined) =>
    typeof rank === "number" && Number.isInteger(rank) && rank > 0;
  const vectorRank =
    source.vector_rank ??
    candidate?.vector_rank ??
    (!merged && source.search_source === "vector" ? source.rank : undefined) ??
    (!merged && raw?.rank != null ? raw.rank : undefined);
  const lexicalRank =
    source.lexical_rank ??
    candidate?.lexical_rank ??
    (source.search_source === "lexical" ? source.rank : undefined);
  const vector =
    validRank(source.vector_rank ?? candidate?.vector_rank) ||
    source.search_source === "vector" ||
    raw?.search_source === "vector" ||
    Number.isFinite(source.cosine_similarity ?? candidate?.cosine_similarity) ||
    (!merged &&
      !source.search_source &&
      !!raw &&
      !!stats?.collection &&
      !!stats.embeddingModel);
  const lexical =
    validRank(lexicalRank) ||
    source.search_source === "lexical" ||
    raw?.search_source === "lexical" ||
    Number.isFinite(source.bm25_score ?? candidate?.bm25_score);
  const cosine =
    source.cosine_similarity ??
    candidate?.cosine_similarity ??
    (vector && !merged ? source.score : null);
  const bm25 =
    source.bm25_score ??
    candidate?.bm25_score ??
    (source.search_source === "lexical" ? source.score : null);
  const rrf = source.rrf_score ?? candidate?.rrf_score;
  return {
    vector,
    lexical,
    vectorRank: vector ? vectorRank : undefined,
    lexicalRank: lexical ? lexicalRank : undefined,
    cosine,
    bm25,
    rrf,
    included:
      source.included_in_context ??
      candidate?.included_in_context ??
      raw?.included_in_context,
  };
}
export function AnswerContent({
  busy,
  result,
}: {
  busy: boolean;
  result: RagResult | null;
}) {
  return (
    <Stack spacing={2}>
      <KnowledgeCard title="Answer" icon={<FormatQuoteOutlined />}>
        <Stack spacing={2} aria-live="polite" aria-busy={busy}>
          {busy ? (
            <>
              <LinearProgress />
              <Typography role="status">Processing question…</Typography>
            </>
          ) : result ? (
            <>
              {(result.warning ?? result.stats?.hybrid?.warning) && (
                <Alert severity="warning">
                  {result.warning ?? result.stats?.hybrid?.warning}
                </Alert>
              )}
              {result.error ? (
                <Alert severity="error">{result.error}</Alert>
              ) : result.insufficient ? (
                <Alert severity="info">
                  {result.answer} {result.detail}
                </Alert>
              ) : (
                <Typography sx={{ whiteSpace: "pre-wrap" }}>
                  {result.answer}
                </Typography>
              )}
              {result.historyWarning && (
                <Alert severity="warning">{result.historyWarning}</Alert>
              )}
              {result.stats && <RequestStatistics s={result.stats} />}
            </>
          ) : (
            <Typography color="text.secondary">
              Submit a question to see the answer here.
            </Typography>
          )}
        </Stack>
      </KnowledgeCard>
      <KnowledgeCard title="Retrieved chunks" icon={<SegmentOutlined />}>
        <Stack spacing={1}>
          {result?.sources?.length ? (
            result.sources.map((s, index) => {
              const details = chunkRetrievalDetails(s, result.stats);
              return (
                <Box
                  key={s.chunk_id}
                  component="details"
                  sx={{
                    p: 1.25,
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1,
                  }}
                >
                  <Box
                    component="summary"
                    sx={{ cursor: "pointer", overflowWrap: "anywhere" }}
                  >
                    <Typography component="span" variant="subtitle2">
                      [{s.ref}] {s.file_name}
                    </Typography>
                    <Box
                      component="span"
                      sx={{
                        display: "inline-flex",
                        gap: 0.5,
                        mx: 1,
                        verticalAlign: "middle",
                      }}
                    >
                      {details.vector && (
                        <Chip
                          component="span"
                          size="small"
                          variant="outlined"
                          color="primary"
                          label="Vector"
                          sx={{ height: 20, fontSize: 11 }}
                        />
                      )}
                      {details.lexical && (
                        <Chip
                          component="span"
                          size="small"
                          variant="outlined"
                          color="secondary"
                          label="BM25"
                          sx={{ height: 20, fontSize: 11 }}
                        />
                      )}
                      {!details.vector && !details.lexical && (
                        <Typography
                          component="span"
                          variant="caption"
                          color="text.secondary"
                        >
                          Retrieval source unavailable
                        </Typography>
                      )}
                    </Box>
                    {` · rank ${s.final_rank ?? index + 1} · `}
                    {details.rrf != null
                      ? `RRF ${metric(details.rrf)}`
                      : details.lexical
                        ? `BM25 ${metric(details.bm25)}`
                        : details.vector
                          ? `Cosine similarity ${metric(details.cosine)}`
                          : "Score unavailable"}
                  </Box>
                  {details.vector && (
                    <Typography variant="caption" display="block">
                      Vector rank: {metric(details.vectorRank)} · Cosine
                      similarity: {metric(details.cosine)}
                    </Typography>
                  )}
                  {details.lexical && (
                    <Typography variant="caption" display="block">
                      BM25 rank: {metric(details.lexicalRank)} · BM25 score:{" "}
                      {metric(details.bm25)}
                    </Typography>
                  )}
                  {details.rrf != null && (
                    <Typography variant="caption" display="block">
                      RRF score: {metric(details.rrf)}
                    </Typography>
                  )}
                  <Typography variant="caption" display="block">
                    Included in context:{" "}
                    {details.included === true
                      ? "Yes"
                      : details.included === false
                        ? "No"
                        : "Unavailable"}
                  </Typography>
                  <Typography variant="caption">
                    {[
                      s.section,
                      s.page_references.length
                        ? "Pages " + s.page_references.join(", ")
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Typography>
                  <Typography
                    sx={{
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      my: 1,
                    }}
                  >
                    {s.text}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ overflowWrap: "anywhere" }}
                  >
                    {s.source} · {s.chunking_strategy} · {s.chunk_id}
                  </Typography>
                </Box>
              );
            })
          ) : (
            <Typography color="text.secondary">
              {result?.stats?.enabled === false
                ? "Retrieval was disabled for this question."
                : "No retrieved chunks to display."}
            </Typography>
          )}
          {!!result?.sources?.length && (
            <Typography variant="caption" color="text.secondary">
              {result.sources.some(
                (s) => chunkRetrievalDetails(s, result.stats).rrf != null,
              )
                ? "Ranked by Reciprocal Rank Fusion (RRF), not cosine similarity."
                : result.sources.every((s) => {
                      const detail = chunkRetrievalDetails(s, result.stats);
                      return detail.lexical && !detail.vector;
                    })
                  ? "Ranked by BM25: lower scores are better. Scores are not comparable with vector similarity."
                  : result.sources.every(
                        (s) => chunkRetrievalDetails(s, result.stats).vector,
                      )
                    ? "Ranked by Cosine similarity."
                    : "Ranking scores use their recorded retrieval source. Missing values are unavailable."}
            </Typography>
          )}
        </Stack>
      </KnowledgeCard>
    </Stack>
  );
}
export function KnowledgeAnswer({
  docs = [],
  batches = [],
  index = emptyIndex,
  defaultModel,
  registry,
}: {
  docs?: DocumentRecord[];
  batches?: ChunkBatch[];
  index?: IndexState;
  defaultModel: string;
  registry: ProviderRegistry;
}) {
  const [question, setQuestion] = useState(""),
    [enabled, setEnabled] = useState(ragConfig.enabled),
    [retrievalMode, setRetrievalMode] = useState<RetrievalMode>(ragConfig.retrievalMode),
    [strategy, setStrategy] = useState<Strategy>(ragConfig.strategy),
    [k, setK] = useState(String(ragConfig.topK)),
    [lexicalK, setLexicalK] = useState(String(ragConfig.topK)),
    [hybridVectorK, setHybridVectorK] = useState(String(ragConfig.vectorTopK)),
    [hybridLexicalK, setHybridLexicalK] = useState(String(ragConfig.lexicalTopK)),
    [finalK, setFinalK] = useState(String(ragConfig.finalTopK)),
    [threshold, setThreshold] = useState(0.30),
    [thresholdEnabled, setThresholdEnabled] = useState(false),
    [provider, setProvider] = useState("openai"),
    [model, setModel] = useState(() =>
      registry.modelOptionsFor("openai").includes(defaultModel)
        ? defaultModel
        : (registry.modelOptionsFor("openai")[0] ?? ""),
    ),
    [result, setResult] = useState<RagResult | null>(null),
    [busy, setBusy] = useState(false),
    [modelSettingsAnchor, setModelSettingsAnchor] = useState<HTMLElement | null>(null);
  const lock = useRef(false);
  const [selection, setSelection] = useState<string[] | null>(null);
  const selectedIds = docs
    .filter(
      (d) =>
        (retrievalMode !== "vector" ? lexicalAvailable(d,strategy,batches) : lifecycle(d, strategy, batches, index).available) &&
        (selection === null || selection.includes(d.document_id)),
    )
    .map((d) => d.document_id);
  const noScope = enabled && !selectedIds.length;
  const models = registry.modelOptionsFor(provider);
  const endpointSupported =
    registry.endpointFor(provider) === registry.originalEndpointFor(provider);
  const invalidValue = (value: string) => !Number.isInteger(Number(value)) || Number(value) < 1 || Number(value) > ragConfig.maxTopK;
  const invalidK = enabled && (retrievalMode === "hybrid"
    ? [hybridVectorK, hybridLexicalK, finalK].some(invalidValue)
    : invalidValue(retrievalMode === "lexical" ? lexicalK : k));
  const questionText = question.trim();
  const canAsk = !!questionText && !busy && !noScope && endpointSupported && !invalidK && !!model;
  async function ask() {
    if (lock.current || !canAsk) return;
    lock.current = true;
    setBusy(true);
    setResult(null);
    try {
      setResult(
        await answerRequest({
          question: questionText,
          enabled,
          retrievalMode,
          strategy,
          documentIds: enabled && selection !== null ? selectedIds : null,
          topK: Number(retrievalMode === "hybrid" ? finalK : retrievalMode === "lexical" ? lexicalK : k),
          ...(retrievalMode === "hybrid" ? {vectorTopK:Number(hybridVectorK),lexicalTopK:Number(hybridLexicalK),finalTopK:Number(finalK)} : {}),
          threshold: enabled && retrievalMode !== "lexical" && thresholdEnabled ? threshold : null,
          provider,
          model,
        }),
      );
    } catch {
      setResult({
        error:
          "Could not reach the Knowledge Base backend. Check the connection before retrying.",
        sources: [],
      });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          md: "minmax(270px,.5fr) minmax(0,1.5fr)",
        },
        gap: 2,
        alignItems: "start",
      }}
    >
      <Stack spacing={1}>
        <KnowledgeCard
          title="Question"
          icon={<ChatBubbleOutline />}
          aside={
            <Tooltip title="Model Settings">
              <IconButton
                size="small"
                aria-label="Open Model Settings"
                aria-haspopup="dialog"
                aria-expanded={!!modelSettingsAnchor}
                aria-controls={modelSettingsAnchor ? "rag-model-settings" : undefined}
                onClick={(event) => {
                  const anchor = event.currentTarget;
                  setModelSettingsAnchor((current) => (current ? null : anchor));
                }}
              >
                <SettingsOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          }
        >
          <Stack spacing={1}>
            <TextField
              disabled={busy}
              multiline
              minRows={3}
              label="Your question"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setResult(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void ask();
                }
              }}
            />
            <DocumentPicker
              docs={docs}
              retrievalMode={retrievalMode}
              strategy={strategy}
              index={index}
              batches={batches}
              selection={selection}
              change={(v) => {
                setSelection(v);
                setResult(null);
              }}
              disabled={!enabled || busy}
            />
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <FormControlLabel
                control={
                  <Switch
                    checked={enabled}
                    disabled={busy}
                    onChange={(_, v) => {
                      setEnabled(v);
                      setResult(null);
                    }}
                  />
                }
                label="Enable RAG"
              />
              <Button
                disabled={!canAsk}
                variant="contained"
                onClick={() => void ask()}
              >
                Ask
              </Button>
            </Stack>
            {!endpointSupported && (
              <Alert severity="warning">
                The saved conversational connection requires the provider’s standard
                endpoint.
              </Alert>
            )}
          </Stack>
          <Popover
            id="rag-model-settings"
            open={!!modelSettingsAnchor}
            anchorEl={modelSettingsAnchor}
            onClose={() => setModelSettingsAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            marginThreshold={16}
            slotProps={{
              backdrop: {
                invisible: true,
                sx: { backgroundColor: "transparent", backdropFilter: "none" },
              },
              paper: {
                role: "dialog",
                "aria-label": "Model Settings",
                sx: { p: 2, width: 320, maxWidth: "calc(100vw - 32px)" },
              },
            }}
          >
            <Stack spacing={1.5}>
              <TextField
                select
                fullWidth
                disabled={busy}
                label="Conversational provider"
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  setModel(registry.modelOptionsFor(e.target.value)[0] ?? "");
                  setResult(null);
                }}
              >
                {registry
                  .executionOptions()
                  .filter((p) =>
                    ["openai", "opencode-console", "opencode-go"].includes(p.id),
                  )
                  .map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.label}
                    </MenuItem>
                  ))}
              </TextField>
              <TextField
                fullWidth
                select
                disabled={busy}
                label="Conversational model"
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  setResult(null);
                }}
              >
                {models.map((id) => (
                  <MenuItem key={id} value={id}>
                    {id}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Popover>
        </KnowledgeCard>
        <KnowledgeCard title="Retrieval Settings" icon={<TuneOutlined />}>
          <Stack spacing={1.5} sx={{ containerType: "inline-size" }}>
            <StrategyField
              disabled={!enabled || busy}
              value={strategy}
              change={(v) => {
                setStrategy(v);
                setResult(null);
              }}
            />
            <TextField
              fullWidth
              select
              label="Retrieval mode"
              value={retrievalMode}
              disabled={!enabled || busy}
              onChange={(e) => {
                setRetrievalMode(e.target.value as RetrievalMode);
                setResult(null);
              }}
            >
              <MenuItem value="vector">Vector Search</MenuItem>
              <MenuItem value="lexical">Lexical Search</MenuItem>
              <MenuItem value="hybrid">Hybrid Search</MenuItem>
            </TextField>
            {(retrievalMode === "hybrid"
              ? ([
                  ["Vector Top K", hybridVectorK, setHybridVectorK],
                  ["Lexical Top K", hybridLexicalK, setHybridLexicalK],
                  ["Final Top K", finalK, setFinalK],
                ] as const)
              : retrievalMode === "lexical"
                ? ([["Lexical Top K", lexicalK, setLexicalK]] as const)
                : ([["Vector Top K", k, setK]] as const)
            ).map(([label, value, setValue]) => {
              const invalid = invalidValue(value);
              const change = (next: string) => {
                setValue(next);
                setResult(null);
              };
              const labelId = "rag-" + label.toLowerCase().replaceAll(" ", "-");
              return (
                <Stack key={label} spacing={0.5}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                  >
                    <Typography
                      id={labelId}
                      sx={{ minWidth: 0, overflowWrap: "anywhere" }}
                    >
                      {label}
                    </Typography>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        height: 34,
                        flexShrink: 0,
                        border: 1,
                        borderColor: invalid ? "error.main" : "divider",
                        borderRadius: 1,
                      }}
                    >
                      <IconButton
                        size="small"
                        sx={{ width: 32, height: 32, p: 0, borderRadius: 0 }}
                        aria-label={"Decrease " + label}
                        disabled={!enabled || busy || invalid || Number(value) <= 1}
                        onClick={() => change(String(Number(value) - 1))}
                      >
                        <RemoveOutlined fontSize="small" />
                      </IconButton>
                      <TextField
                        type="number"
                        label={label}
                        value={value}
                        disabled={!enabled || busy}
                        error={invalid}
                        variant="standard"
                        sx={{
                          width: 40,
                          height: 32,
                          m: 0,
                          "& .MuiInputBase-root": { height: 32, m: 0, p: 0 },
                          "& input": {
                            height: 32,
                            boxSizing: "border-box",
                            textAlign: "center",
                            p: 0,
                            m: 0,
                            lineHeight: "32px",
                            fontVariantNumeric: "tabular-nums",
                            MozAppearance: "textfield",
                          },
                          "& input::-webkit-inner-spin-button,& input::-webkit-outer-spin-button":
                            { WebkitAppearance: "none", m: 0 },
                        }}
                        slotProps={{
                          inputLabel: {
                            sx: {
                              position: "absolute",
                              width: 1,
                              height: 1,
                              p: 0,
                              overflow: "hidden",
                              clip: "rect(0,0,0,0)",
                              whiteSpace: "nowrap",
                            },
                          },
                          input: { disableUnderline: true },
                          htmlInput: {
                            min: 1,
                            max: ragConfig.maxTopK,
                            step: 1,
                            "aria-labelledby": labelId,
                            "aria-describedby": invalid
                              ? labelId + "-error"
                              : undefined,
                          },
                        }}
                        onChange={(e) => change(e.target.value)}
                      />
                      <IconButton
                        size="small"
                        sx={{ width: 32, height: 32, p: 0, borderRadius: 0 }}
                        aria-label={"Increase " + label}
                        disabled={
                          !enabled ||
                          busy ||
                          invalid ||
                          Number(value) >= ragConfig.maxTopK
                        }
                        onClick={() => change(String(Number(value) + 1))}
                      >
                        <AddOutlined fontSize="small" />
                      </IconButton>
                    </Box>
                  </Stack>
                  {invalid && (
                    <Typography
                      id={labelId + "-error"}
                      variant="caption"
                      color="error"
                      role="alert"
                    >
                      Choose 1–{ragConfig.maxTopK}
                    </Typography>
                  )}
                </Stack>
              );
            })}
            {retrievalMode !== "lexical" && (
              <>
                <FormControlLabel
                  control={
                    <Switch
                      checked={thresholdEnabled}
                      disabled={!enabled || busy}
                      onChange={(_, v) => setThresholdEnabled(v)}
                    />
                  }
                  label="Enable Similarity Threshold"
                />
                <Tooltip title="Cosine similarity measures vector similarity. It is not an answer confidence percentage.">
                  <Box>
                    <Typography>
                      Similarity threshold · {threshold.toFixed(2)}
                    </Typography>
                    <Box sx={{ px: 2.5, pt: 0.5 }}>
                      <Slider
                        aria-label="Similarity threshold"
                        disabled={!enabled || busy || !thresholdEnabled}
                        value={threshold}
                        onChange={(_, v) => setThreshold(v as number)}
                        min={0}
                        max={1}
                        step={0.01}
                        marks={[
                          { value: 0, label: "0.00" },
                          { value: 0.25, label: "0.25" },
                          { value: 0.5, label: "0.50" },
                          { value: 0.75, label: "0.75" },
                          { value: 1, label: "1.00" },
                        ]}
                      />
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="caption" color="text.secondary">
                          Low
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          High
                        </Typography>
                      </Stack>
                    </Box>
                  </Box>
                </Tooltip>
              </>
            )}
          </Stack>
        </KnowledgeCard>
      </Stack>
      <AnswerContent busy={busy} result={result} />
    </Box>
  );
}
