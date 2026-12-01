import { KnowledgeExplorer } from "./knowledge-explorer";
import ScatterPlotOutlined from "@mui/icons-material/ScatterPlotOutlined";
import {
  emptyIndex,
  indexing,
  pendingChunks,
  type IndexState,
} from "./knowledge-document-state";
import { indexRequest } from "./knowledge-api";
import { strategies } from "./knowledge-chunk-config";
import { IndexPanel } from "./knowledge-index-panel";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import LayersOutlined from "@mui/icons-material/LayersOutlined";
import BarChartOutlined from "@mui/icons-material/BarChartOutlined";
import { WorkspaceTab, WorkspaceTabs } from "./workspace-navigation";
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
const tabs = ["Answer", "Chunks", "Statistics", "3D Explorer"] as const;
const icons = [<ChatBubbleOutline />, <LayersOutlined />, <BarChartOutlined />, <ScatterPlotOutlined />];
type Tab = (typeof tabs)[number];
export function KnowledgeBaseWorkspace({
  registry,
  defaultModel,
}: {
  registry: ProviderRegistry;
  defaultModel: string;
}) {
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>("Answer"),
    [id, setId] = useState("all");
  const [statsDoc, setStatsDoc] = useState<DocumentRecord | null>(null);
  const [dialog, setDialog] = useState<"upload" | "manage" | null>(null);
  const [strategy, setStrategy] = useState<Strategy>("Fixed Size"),
    [settings, setSettings] = useState(defaults);
  const [batches, setBatches] = useState<ChunkBatch[]>([]),
    [busy, setBusy] = useState(false),
    [actionError, setActionError] = useState("");
  const [index, setIndex] = useState<IndexState>(emptyIndex);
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
      setId((v) =>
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
  const scope = docs.filter((d) => id === "all" || d.document_id === id);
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
        if (
          selected.some((b) => b.active) &&
          !window.confirm(
            "Replace existing " +
              strategy +
              " batches in this scope? Successful replacements require new approval and indexing.",
          )
        )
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
      <WorkspaceTabs
        value={tab}
        onChange={(_, t: Tab) => setTab(t)}
        aria-label="Knowledge Base views"
      >
        {tabs.map((t, i) => (
          <WorkspaceTab
            key={t}
            label={
              t === "Chunks" && pendingDocs.count
                ? t + " (" + pendingDocs.count + ")"
                : t
            }
            value={t}
            icon={icons[i]}
            id={"kb-tab-" + t}
            aria-controls={"kb-panel-" + t}
          />
        ))}
      </WorkspaceTabs>
      {(tab === "Chunks" || tab === "Statistics") && (
        <DocumentToolbar
          docs={docs}
          id={tab === "Chunks" ? id : (statsDoc?.document_id ?? "all")}
          select={(value) =>
            tab === "Chunks"
              ? setId(value)
              : setStatsDoc(docs.find((d) => d.document_id === value) ?? null)
          }
          manage={
            tab === "Chunks"
              ? () => {
                  setDialog("manage");
                  void refresh();
                }
              : undefined
          }
          add={tab === "Chunks" ? () => setDialog("upload") : undefined}
          action={
            tab === "Chunks" &&
            ready.some((d) => pendingChunks([d], batches).count) ? (
              <Button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setActionError("");
                  try {
                    await generateMissing(
                      ready.map((d) => d.document_id),
                      strategies,
                    );
                  } catch (e) {
                    setActionError(String(e));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Generate missing chunks (
                {ready.filter((d) => pendingChunks([d], batches).count).length})
              </Button>
            ) : undefined
          }
        />
      )}
      {tab === "Statistics" && (
        <Typography variant="body2">
          {
            (statsDoc
              ? docs.filter((d) => d.document_id === statsDoc.document_id)
              : docs
            ).length
          }{" "}
          documents ·{" "}
          {
            (statsDoc
              ? docs.filter((d) => d.document_id === statsDoc.document_id)
              : docs
            ).filter((d) => d.processing_status === "Ready").length
          }{" "}
          prepared ·{" "}
          {
            (statsDoc
              ? docs.filter((d) => d.document_id === statsDoc.document_id)
              : docs
            ).filter((d) => d.processing_status === "Failed").length
          }{" "}
          failed ·{" "}
          {
            pendingChunks(
              statsDoc
                ? docs.filter((d) => d.document_id === statsDoc.document_id)
                : docs,
              batches,
            ).count
          }{" "}
          awaiting chunks
        </Typography>
      )}
      <Box
        role="tabpanel"
        id={"kb-panel-" + tab}
        aria-labelledby={"kb-tab-" + tab}
      >
        <Box hidden={tab !== "Answer"}>
          <KnowledgeAnswer
            registry={registry}
            docs={docs}
            batches={batches}
            index={index}
            defaultModel={defaultModel}
          />
        </Box>
        {tab === "3D Explorer" && <KnowledgeExplorer indexRevision={JSON.stringify(index.eligible)} />}
        {(tab === "Chunks" || tab === "Statistics") && (
          <Stack spacing={2}>
            {actionError && <Alert severity="error">{actionError}</Alert>}
            {tab === "Chunks" ? (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "minmax(270px,.65fr) minmax(0,1.35fr)",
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
                  <IndexPanel
                    batches={scoped}
                    docIds={scope.map((d) => d.document_id)}
                    strategy={strategy}
                    comparison={false}
                  />
                </Stack>
                <StoredChunks
                  batches={selected}
                  ready={ready.length}
                  approve={(id) => void act(id)}
                  retry={(b) => void act(undefined, b)}
                  busy={busy || generating}
                  revision={batches
                    .filter((b) => b.active)
                    .map((b) => b.batch_id)
                    .join(",")}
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
            {tab === "Statistics" && (
              <IndexPanel
                batches={
                  statsDoc
                    ? batches.filter(
                        (b) => b.document_id === statsDoc.document_id,
                      )
                    : batches
                }
                docIds={
                  statsDoc
                    ? [statsDoc.document_id]
                    : docs.map((d) => d.document_id)
                }
                strategy={strategy}
                comparison={true}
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
