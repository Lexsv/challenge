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
  Chip,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Stack,
  Switch, Slider, Tooltip,
  TextField,
  Typography,
} from "@mui/material";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import FormatQuoteOutlined from "@mui/icons-material/FormatQuoteOutlined";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import SegmentOutlined from "@mui/icons-material/SegmentOutlined";
import { KnowledgeCard, StrategyField } from "./knowledge-base-common";
import { type Strategy } from "./knowledge-chunk-config";
import {
  ragConfig,
  type RagResult,
  type RagStats,
} from "./knowledge-rag-config";
import { answerRequest } from "./knowledge-api";
import type { ProviderRegistry } from "./provider-registry";

const time = (v: number | null) =>
  v === null ? "—" : v.toLocaleString() + " ms";
function Statistics({ s }: { s: RagStats }) {
  const rows = [
    ["Mode", s.enabled ? "RAG · " + (s.retrievalMode === "lexical" ? "Lexical · " : "Vector · ") + s.strategy : "Direct answer"],
    ["Conversational model", s.provider + " / " + (s.returnedModel ?? s.model)],
    ["Embedding model", s.embeddingModel],
    ["Scope", s.selectionMode],
    [
      "Eligible / selected",
      s.enabled ? s.eligibleDocuments + " / " + s.selectedCount : "—",
    ],
    [
      "Selected documents",
      s.selectedDocuments
        ?.map((d) => d.file_name + " (" + d.id + ")")
        .join(", ") || "—",
    ],
    [
      "Top K / threshold",
      s.enabled ? s.topK + " / " + (s.threshold ?? "Disabled") : "—",
    ],
    ["Retrieved chunks", s.retrieved],
    ["Distinct source documents", s.distinctSources],
    ["Question embedding tokens", s.embeddingTokens],
    ["Conversational input tokens", s.inputTokens],
    ["Conversational output tokens", s.outputTokens],
    ["Question embedding", time(s.embeddingMs)],
    [s.retrievalMode === "lexical" ? "Lexical search" : "Vector search", time(s.retrievalMs)],
    ["LLM request", time(s.llmMs)],
    ["Total time", time(s.totalMs)],
    [
      "Estimated total cost",
      s.totalCost === null ? null : "US$" + s.totalCost.toFixed(8),
    ],
  ];
  return (
    <Box>
      <Typography variant="subtitle2">Request statistics</Typography>
      <Box
        component="dl"
        sx={{
          display: "grid",
          gridTemplateColumns: "auto minmax(0,1fr)",
          gap: 0.5,
          m: 0,
          mt: 1,
        }}
      >
        {rows.map(([key, v]) => (
          <Box component="div" sx={{ display: "contents" }} key={key}>
            <Typography component="dt" variant="caption" color="text.secondary">
              {key}
            </Typography>
            <Typography
              component="dd"
              variant="caption"
              sx={{ m: 0, overflowWrap: "anywhere" }}
            >
              {v ?? "—"}
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary">
        Tokens are provider-reported. A dash indicates an unused stage or
        unavailable measurement.
      </Typography>
    </Box>
  );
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
              {result.historyWarning && <Alert severity="warning">{result.historyWarning}</Alert>}
              {result.stats && <Statistics s={result.stats} />}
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
            result.sources.map((s) => (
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
                  {" · "}
                  {s.search_source === "lexical" ? `Lexical · rank ${s.rank} · BM25 ${s.score.toPrecision(6)}` : s.score.toFixed(4)}
                </Box>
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
            ))
          ) : (
            <Typography color="text.secondary">
              {result?.stats?.enabled === false
                ? "Retrieval was disabled for this question."
                : "No retrieved chunks to display."}
            </Typography>
          )}
          {!!result?.sources?.length && (
            <Typography variant="caption" color="text.secondary">
              {result.sources[0].search_source === "lexical" ? "Ranked by BM25: lower scores are better. Scores are not comparable with vector similarity." : "Ranked by Cosine similarity."}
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
    [retrievalMode, setRetrievalMode] = useState<"vector" | "lexical">(ragConfig.retrievalMode),
    [strategy, setStrategy] = useState<Strategy>(ragConfig.strategy),
    [k, setK] = useState(String(ragConfig.topK)),
    [lexicalK, setLexicalK] = useState(String(ragConfig.topK)),
    [threshold, setThreshold] = useState(0.30),
    [thresholdEnabled, setThresholdEnabled] = useState(false),
    [provider, setProvider] = useState("openai"),
    [model, setModel] = useState(() =>
      registry.modelOptionsFor("openai").includes(defaultModel)
        ? defaultModel
        : (registry.modelOptionsFor("openai")[0] ?? ""),
    ),
    [result, setResult] = useState<RagResult | null>(null),
    [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [selection, setSelection] = useState<string[] | null>(null);
  const selectedIds = docs
    .filter(
      (d) =>
        (retrievalMode === "lexical" ? lexicalAvailable(d,strategy,batches) : lifecycle(d, strategy, batches, index).available) &&
        (selection === null || selection.includes(d.document_id)),
    )
    .map((d) => d.document_id);
  const noScope = enabled && !selectedIds.length;
  const models = registry.modelOptionsFor(provider);
  const endpointSupported =
    registry.endpointFor(provider) === registry.originalEndpointFor(provider);
  const invalidK =
    enabled &&
    (!Number.isInteger(Number(retrievalMode === "lexical" ? lexicalK : k)) ||
      Number(retrievalMode === "lexical" ? lexicalK : k) < 1 ||
      Number(retrievalMode === "lexical" ? lexicalK : k) > ragConfig.maxTopK);
  async function ask() {
    if (
      lock.current ||
      noScope ||
      !endpointSupported ||
      invalidK ||
      !model
    )
      return;
    if (!question.trim()) {
      setResult({ error: "Enter a question.", sources: [] });
      return;
    }
    lock.current = true;
    setBusy(true);
    setResult(null);
    try {
      setResult(
        await answerRequest({
          question: question.trim(),
          enabled,
          retrievalMode,
          strategy,
          documentIds: enabled && selection !== null ? selectedIds : null,
          topK: Number(retrievalMode === "lexical" ? lexicalK : k),
          threshold: enabled && retrievalMode === "vector" && thresholdEnabled ? threshold : null,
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
        <KnowledgeCard title="Question" icon={<ChatBubbleOutline />}>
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
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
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
                disabled={
                  busy ||
                  noScope ||
                  !endpointSupported ||
                  !model ||
                  invalidK ||
                  false
                }
                variant="contained"
                onClick={() => void ask()}
              >
                Ask
              </Button>
            </Stack>
          </Stack>
        </KnowledgeCard>
        <KnowledgeCard title="Model Settings" icon={<TuneOutlined />}>
          <Stack spacing={1}>
            {!endpointSupported && (
              <Alert severity="warning">
                The saved conversational connection requires the provider’s
                standard endpoint.
              </Alert>
            )}
            <Stack direction="column" gap={1}>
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
                    ["openai", "opencode-console", "opencode-go"].includes(
                      p.id,
                    ),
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
          </Stack>
        </KnowledgeCard>
        <KnowledgeCard title="Retrieval Settings" icon={<TuneOutlined />}>
          <Stack spacing={1}>
            <TextField select label="Retrieval mode" value={retrievalMode} disabled={!enabled || busy}
              onChange={e => {setRetrievalMode(e.target.value as "vector" | "lexical");setResult(null);}}>
              <MenuItem value="vector">Vector Search</MenuItem>
              <MenuItem value="lexical">Lexical Search</MenuItem>
            </TextField>
            <Stack direction={{ xs: "column", sm: "row" }} gap={1.5}>
              <StrategyField
                label="Index"
                fullWidth
                disabled={!enabled || busy}
                value={strategy}
                change={(v) => {
                  setStrategy(v);
                  setResult(null);
                }}
              />
              <TextField
                fullWidth
                type="number"
                label={retrievalMode === "lexical" ? "Lexical Top K" : "Top K"}
                disabled={!enabled || busy}
                value={retrievalMode === "lexical" ? lexicalK : k}
                error={invalidK}
                helperText={
                  invalidK ? "Choose 1–" + ragConfig.maxTopK : undefined
                }
                onChange={(e) => {
                  (retrievalMode === "lexical" ? setLexicalK : setK)(e.target.value);
                  setResult(null);
                }}
              />
            </Stack>
            {retrievalMode === "vector" && <><FormControlLabel control={<Switch checked={thresholdEnabled} disabled={!enabled || busy} onChange={(_,v)=>setThresholdEnabled(v)}/>} label="Enable Similarity Threshold" />
            <Tooltip title="Cosine similarity measures vector similarity. It is not an answer confidence percentage."><Box><Typography>Similarity threshold · {threshold.toFixed(2)}</Typography><Slider aria-label="Similarity threshold" disabled={!enabled || busy || !thresholdEnabled} value={threshold} onChange={(_,v)=>setThreshold(v as number)} min={0} max={1} step={0.01} marks={[{value:0,label:"0.00 Low"},{value:.25,label:"0.25"},{value:.5,label:"0.50"},{value:.75,label:"0.75"},{value:1,label:"1.00 High"}]} /></Box></Tooltip></>}
          </Stack>
        </KnowledgeCard>
      </Stack>
      <AnswerContent busy={busy} result={result} />
    </Box>
  );
}
