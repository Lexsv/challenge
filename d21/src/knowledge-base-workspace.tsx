import { StatisticsViewSelector } from './knowledge-statistics';
import { SimpleQueryHistory } from './knowledge-history-simple';
import { KnowledgeExplorer } from "./knowledge-explorer";
import { defaultEmbeddingModel, isEmbeddingModel, ollamaEmbeddingKey, type EmbeddingModel } from "./embedding-config";
import { ollamaEmbeddingDimensions } from "./ollama-protocol";
import ScatterPlotOutlined from "@mui/icons-material/ScatterPlotOutlined";
import FolderOutlined from "@mui/icons-material/FolderOutlined";
import AddOutlined from "@mui/icons-material/AddOutlined";
import {
  emptyIndex,
  indexing,
  pendingChunks,
  type IndexState,
} from "./knowledge-document-state";
import { indexRequest } from "./knowledge-api";
import { strategies } from "./knowledge-chunk-config";
import { IndexPanel } from "./knowledge-index-panel";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Alert, Box, Button, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import LayersOutlined from "@mui/icons-material/LayersOutlined";
import BarChartOutlined from "@mui/icons-material/BarChartOutlined";
import { WorkspaceHeaderSlot, WorkspaceTab, WorkspaceTabs } from "./workspace-navigation";
import { KnowledgeAnswer } from "./knowledge-base-answer";
import { DocumentToolbar, ChunkingSettings } from "./knowledge-base-chunks";
import { DocumentManager, UploadDocuments } from "./knowledge-base-documents";

import { defaults, type Strategy } from "./knowledge-base-data";
import { StoredComparison } from "./knowledge-stored-comparison";
import { StoredChunks, workingBatch } from "./knowledge-stored-chunks";
import type { ChunkBatch } from "./knowledge-chunk-config";
import { chunkRequest, documentsRequest } from "./knowledge-api";
import { isProcessing, type DocumentRecord } from "./knowledge-ingestion";
import type { ProviderRegistry } from "./provider-registry";
import type { AiModelAssignment } from "./ai-configuration-contract";
const tabs = ["Answer", "Chunks", "Statistics", "3D Explorer"] as const;
const icons = [<ChatBubbleOutline />, <LayersOutlined />, <BarChartOutlined />, <ScatterPlotOutlined />];
type Tab = (typeof tabs)[number] | "Chat";
export function confirmRegeneration(strategy: Strategy, hasExisting: boolean, confirm: (message: string) => boolean) {
  return !hasExisting || confirm(
    "Regenerate existing " + strategy + " batches in this scope? A successful replacement removes the previous chunks and approval, retires their index, and removes obsolete vectors and unreferenced cached embeddings. If vector cleanup fails, it remains pending for retry. New chunks require review and approval and may require new embedding and indexing costs.",
  );
}
export function DocumentHeaderControls({
  count,
  add,
  manage,
}: {
  count: number;
  add: () => void;
  manage: () => void;
}) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mr: 0.5 }}>
      <Tooltip title="Add document">
        <IconButton
          aria-label="Add document"
          onClick={add}
          sx={{ width: 40, height: 40 }}
        >
          <AddOutlined />
        </IconButton>
      </Tooltip>
      <Tooltip title={`Documents (${count})`}>
        <IconButton
          aria-label={`Documents (${count})`}
          onClick={manage}
          sx={{ width: 40, height: 40 }}
        >
          <Box
            component="span"
            aria-hidden="true"
            sx={{
              position: "relative",
              display: "inline-flex",
              width: 24,
              height: 24,
            }}
          >
            <FolderOutlined />
            <Typography
              component="span"
              sx={{
                position: "absolute",
                left: "50%",
                top: "58%",
                transform: "translate(-50%, -50%)",
                fontSize: 9,
                fontWeight: 700,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {count > 99 ? "99+" : count}
            </Typography>
          </Box>
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

export function KnowledgeBaseWorkspace({
  registry,
  defaultModel,
  answerAssignment,
  embeddingAssignment,
  active = true,
  chat,
}: {
  registry: ProviderRegistry;
  defaultModel: string;
  answerAssignment?: AiModelAssignment | null;
  embeddingAssignment?: AiModelAssignment | null;
  active?: boolean;
  chat?: import("react").ReactNode;
}) {
  const [statsView,setStatsView]=useState<"index"|"history">("index");
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>(chat ? "Chat" : "Answer");
  const [statsDoc, setStatsDoc] = useState<DocumentRecord | null>(null);
  const [dialog, setDialog] = useState<"upload" | "manage" | null>(null);
  const [strategy, setStrategy] = useState<Strategy>("Fixed Size"),
    [settings, setSettings] = useState(defaults);
  const [inspectedDocument, setInspectedDocument] = useState("all");
  const [batches, setBatches] = useState<ChunkBatch[]>([]),
    [busy, setBusy] = useState(false),
    [actionError, setActionError] = useState("");
  const [index, setIndex] = useState<IndexState>(emptyIndex);
  const [localEmbeddingModel, setEmbeddingModel] = useState<EmbeddingModel>(defaultEmbeddingModel);
  useSyncExternalStore(registry.subscribe, registry.getSnapshot, registry.getSnapshot);
  const ollama = registry.get("ollama");
  const localAssignedId = embeddingAssignment?.providerId === "ollama" ? embeddingAssignment.modelId : undefined;
  const dimensions = localAssignedId ? ollamaEmbeddingDimensions(ollama?.ollamaModel?.(localAssignedId)) : undefined;
  useEffect(() => {
    if (active && tab === "Chunks" && localAssignedId)
      void ollama?.discover?.(true).catch(() => {});
  }, [active, tab, localAssignedId, ollama]);
  const embeddingModel = embeddingAssignment === undefined ? localEmbeddingModel :
    embeddingAssignment?.providerId === "openai" && isEmbeddingModel(embeddingAssignment.modelId)
      ? embeddingAssignment.modelId : localAssignedId && dimensions ? ollamaEmbeddingKey(localAssignedId, dimensions) : null;
  const pendingDocs = pendingChunks(docs, batches);
  const workspace = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const serial = ++request.current;
    try {
      const [rows, results, snapshot] = await Promise.all([
        documentsRequest<DocumentRecord[]>(),
        chunkRequest<ChunkBatch[]>(),
        indexRequest<IndexState>(),
      ]);
      if (serial !== request.current) return;
      setIndex({ ...snapshot, eligible: snapshot.eligible ?? [] });
      setDocs(rows);
      setBatches(results);
      setLoaded(true);
      setError("");
      setInspectedDocument((v) =>
        v === "all" || rows.some((d) => d.document_id === v) ? v : "all",
      );
    } catch (e) {
      if (serial === request.current)
        setError(e instanceof Error ? e.message : "Could not load documents.");
    }
  }, []);
  useEffect(() => {
    void refresh();
    return () => {
      request.current++;
    };
  }, [refresh, tab]);
  const pending =
    docs.some((d) => isProcessing(d.processing_status)) ||
    batches.some((b) => workingBatch(b.status));
  useEffect(() => {
    const t = setInterval(
      () => {
        if (!document.hidden && workspace.current?.getClientRects().length)
          void refresh();
      },
      pending || index.jobs.some((j) => indexing(j.status)) ? 400 : 3500,
    );
    return () => clearInterval(t);
  }, [pending, refresh, index.jobs.some((j) => indexing(j.status))]);
  const scope = docs.filter((d) => inspectedDocument === "all" || d.document_id === inspectedDocument);
  const ready = scope.filter((d) => d.processing_status === "Ready");
  const scoped = batches.filter((b) =>
    scope.some((d) => d.document_id === b.document_id),
  );
  const selected = scoped.filter((b) => b.strategy === strategy);
  const generating = selected.some((b) => workingBatch(b.status));
  async function generateMissing(ids: string[], selected: readonly Strategy[]) {
    const errors: string[] = [];
    for (const id of ids)
      for (const s of selected) {
        if (
          batches.some(
            (b) =>
              b.document_id === id &&
              b.strategy === s &&
              (workingBatch(b.status) ||
                (b.active && b.integrity === "Passed")),
          )
        )
          continue;
        try {
          await chunkRequest("", {
            document_id: id,
            strategy: s,
            settings: settings[s],
            onlyMissing: true,
          });
        } catch (e) {
          errors.push(
            s + " · " + (e instanceof Error ? e.message : "Generation failed."),
          );
        }
      }
    await refresh();
    if (errors.length) throw Error(errors.join(" "));
  }
  async function act(batchId?: string, retry?: ChunkBatch) {
    if (busy) return;
    setBusy(true);
    setActionError("");
    try {
      if (batchId) await chunkRequest("/" + batchId + "/approve", {});
      else if (retry)
        await chunkRequest("", {
          document_id: retry.document_id,
          strategy: retry.strategy,
          settings: retry.settings,
        });
      else {
        if (!confirmRegeneration(strategy, selected.some((b) => b.active), (message) => window.confirm(message)))
          return;
        const issues: string[] = [];
        for (const d of ready) {
          try {
            await chunkRequest("", {
              document_id: d.document_id,
              strategy,
              settings: settings[strategy],
            });
          } catch (e) {
            issues.push(
              d.file_name +
                " · " +
                (e instanceof Error ? e.message : "Generation failed."),
            );
          }
        }
        setActionError(issues.join(" "));
      }
    } catch (e) {
      setActionError(
        e instanceof Error ? e.message : "Chunk operation failed.",
      );
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  return (
    <Stack
      ref={workspace}
      spacing={1}
      sx={{ maxWidth: 1480, mx: "auto", width: "100%" }}
    >
      {!loaded && !error && (
        <Typography role="status">Loading documents…</Typography>
      )}
      {error && (
        <Alert
          severity="error"
          action={<Button onClick={() => void refresh()}>Retry</Button>}
        >
          {error}
        </Alert>
      )}
      {!!index.sync?.pending && <Alert severity={index.sync.failed ? "error" : "warning"}>Vector synchronization {index.sync.failed ? "has failures and will retry" : "is pending"}: {index.sync.pending} chunk(s){index.sync.failed ? ` · ${index.sync.failed} failed` : ""}. SQLite approval remains authoritative.</Alert>}
      {index.sync?.synchronized === false && !index.sync.pending && <Alert severity="warning">Vector synchronization has not completed its latest verification. SQLite approval remains authoritative.</Alert>}
      {active && <WorkspaceHeaderSlot module="lab" area="actions"><DocumentHeaderControls count={docs.length} add={()=>setDialog("upload")} manage={()=>{setDialog("manage");void refresh();}}/></WorkspaceHeaderSlot>}
      {active && <WorkspaceHeaderSlot module="lab" area="navigation"><WorkspaceTabs
        value={tab}
        onChange={(_, t: Tab) => setTab(t)}
        aria-label="Knowledge Base views"
      >
        {(chat ? ["Chat" as const,...tabs] : tabs).map((t, i) => (
          <WorkspaceTab
            key={t}
            label={
              t === "Chunks" && pendingDocs.count
                ? t + " (" + pendingDocs.count + ")"
                : t === "Answer" ? "Q&A" : t
            }
            value={t}
            icon={t==="Chat"?<ChatBubbleOutline/>:icons[chat?i-1:i]}
            id={"kb-tab-" + t}
            aria-controls={"kb-panel-" + t}
          />
        ))}
      </WorkspaceTabs></WorkspaceHeaderSlot>}
      {tab === "Statistics" && <StatisticsViewSelector value={statsView} onChange={setStatsView}/>}
      {tab === "Statistics" && statsView === "index" && (
        <DocumentToolbar
          docs={docs}
          id={statsDoc?.document_id ?? "all"}
          showAllValue
          select={(value) => setStatsDoc(docs.find((d) => d.document_id === value) ?? null)}
        />
      )}
      <Box
        role="tabpanel"
        id={"kb-panel-" + tab}
        aria-labelledby={"kb-tab-" + tab}
        sx={tab === "Statistics" ? {"& .MuiTableCell-head":{fontWeight:700,bgcolor:"action.hover"},"& .MuiTableCell-root":{py:.75,borderColor:"divider"},"& .MuiTableContainer-root":{overflowX:"auto"}} : undefined}
      >
        {chat && <Box hidden={tab!=="Chat"}>{chat}</Box>}
        <Box hidden={tab !== "Answer"}>
          <KnowledgeAnswer
            registry={registry}
            docs={docs}
            batches={batches}
            index={index}
            defaultModel={defaultModel}
            systemAssignment={answerAssignment}
          />
        </Box>
        {tab === "3D Explorer" && <KnowledgeExplorer indexRevision={JSON.stringify(index.eligible)} />}
        {tab === "Statistics" && statsView === "history" && <SimpleQueryHistory/>}
        {(tab === "Chunks" || (tab === "Statistics" && statsView === "index")) && (
          <Stack spacing={2}>
            {actionError && <Alert severity="error">{actionError}</Alert>}
            {tab === "Chunks" ? (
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
                <Stack spacing={2}>
                  <ChunkingSettings
                    strategy={strategy}
                    changeStrategy={setStrategy}
                    value={settings[strategy]}
                    change={(v) =>
                      setSettings((p) => ({ ...p, [strategy]: v }))
                    }
                    canGenerate={ready.length > 0 && !busy && !generating}
                    generate={() => void act()}
                  />
                  {embeddingModel ? <IndexPanel
                    key={embeddingModel}
                    batches={scoped}
                    docIds={scope.map((d) => d.document_id)}
                    strategy={strategy}
                    comparison={false}
                    selectedModel={embeddingModel}
                    systemAssigned={embeddingAssignment !== undefined}
                    onModelChange={setEmbeddingModel}
                  /> : registry.catalogStatus("ollama").state === "refreshing" && localAssignedId
                    ? <Alert severity="info">Discovering the assigned Ollama embedding model…</Alert>
                    : <Alert severity="error">The embedding assignment is unavailable. Check AI Configuration.</Alert>}
                </Stack>
                <StoredChunks
                  batches={batches.filter((b) => b.strategy === strategy)}
                  documents={docs}
                  ready={ready.length}
                  approve={(id) => void act(id)}
                  retry={(b) => void act(undefined, b)}
                  busy={busy || generating}
                  embeddingModel={embeddingModel}
                  inspectedDocument={inspectedDocument}
                  onInspectDocument={setInspectedDocument}
                  revision={batches
                    .filter((b) => b.active)
                    .map((b) => b.batch_id)
                    .join(",") + JSON.stringify(index.jobs.map(j=>[j.batch_id,j.status,j.indexed_at])) + JSON.stringify(index.sync)}
                />
              </Box>
            ) : (
              <StoredComparison
                batches={
                  statsDoc
                    ? batches.filter(
                        (b) => b.document_id === statsDoc.document_id,
                      )
                    : batches
                }
              />
            )}
          </Stack>
        )}
      </Box>
      {dialog === "upload" && (
        <UploadDocuments
          batches={batches}
          generateMissing={generateMissing}
          docs={docs}
          refresh={refresh}
          close={() => setDialog(null)}
        />
      )}
      {dialog === "manage" && (
        <DocumentManager
          batches={batches}
          docs={docs}
          refresh={refresh}
          close={() => setDialog(null)}
          index={index}
        />
      )}
    </Stack>
  );
}
