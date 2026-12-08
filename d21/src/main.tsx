import type { PendingRetry } from "./result-progress";
import { requestAiConfiguration } from "./ai-configuration-api";
import type { AiConfiguration, AiModelAssignment } from "./ai-configuration-contract";
import { AiConfigurationPage } from "./ai-configuration-page";
import AccountTreeOutlined from "@mui/icons-material/AccountTreeOutlined";
import { OllamaParameters } from "./ollama-parameters";
import { requiresProviderKey } from "./active-providers";
import { appConfig, laboratoryWeek, laboratoryWeeks, type LabsWeek } from "./app-config";
import MenuBookOutlined from "@mui/icons-material/MenuBookOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import Check from "@mui/icons-material/Check";
import { KnowledgeBaseWorkspace } from "./knowledge-base-workspace";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import AssessmentOutlined from "@mui/icons-material/AssessmentOutlined";
import HubOutlined from "@mui/icons-material/HubOutlined";
import ForumOutlined from "@mui/icons-material/ForumOutlined";
import BuildOutlined from "@mui/icons-material/BuildOutlined";
import { WorkspaceHeaderSlot, WorkspaceTabs, WorkspaceTab, WorkspaceShell } from "./workspace-navigation";
import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import { SchedulerWorkspace } from "./scheduler-workspace";
import { ModelField,ProviderField } from "./model-field";
export { ModelField } from "./model-field";
import { credentials, configuredProviderProblem } from "./saved-credentials";
import { ConsoleParameterEditor } from "./console-expert-parameters";
import {
  adjacentExpert,
  expertEditDraft,
  generationModelFor,
  selectExpertProvider,
} from "./interaction-safety";
import { initialLabTab } from "./navigation";
import { expertSettingsError } from "./expert-settings-validation";
import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ThemeProvider,
  CssBaseline,
  Box,
  Stack,
  Typography,
  Paper,
  Button,
  IconButton,
  Checkbox,
  FormControlLabel,
  Radio,
  RadioGroup,
  Switch,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  MenuItem,
  Menu,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tooltip,
  CircularProgress,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import SmartToyOutlined from "@mui/icons-material/SmartToyOutlined";
import StorageOutlined from "@mui/icons-material/StorageOutlined";
import ExtensionOutlined from "@mui/icons-material/ExtensionOutlined";
import SettingsSuggestOutlined from "@mui/icons-material/SettingsSuggestOutlined";
import PlayArrow from "@mui/icons-material/PlayArrow";
import Add from "@mui/icons-material/Add";
import ContentCopyOutlined from "@mui/icons-material/ContentCopyOutlined";
import { duplicateExpert } from "./duplicate-expert";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import Close from "@mui/icons-material/Close";
import ScienceOutlined from "@mui/icons-material/ScienceOutlined";
import PeopleOutline from "@mui/icons-material/PeopleOutline";
import { theme } from "./theme";
import {
  resolveExpert,
  type Expert,
  type Run,
  type Attempt,
  type Settings,
} from "./models";
import { settings } from "./openai-model-compat";
import { respond, type Adapter } from "./openai";
import { generateWithProvider, generationReadiness, validateExperts } from "./generation";
import { createRun, Engine } from "./legacy-engine";
import { ConfigurationError, configurationProblem } from "./engine";
import { ConnectionController } from "./connection";
import {
  createProviderRegistry,
  type ProviderRegistry,
} from "./provider-registry";
import { ParameterEditor } from "./parameter-editor";
import { Providers } from "./providers";
import type { OpenCodeKeys } from "./builtin-connection-settings";
import { statusLabel } from "./labels";
import { ExperimentResults } from "./experiment-results";
import { RunView } from "./results";
import { ComparisonReport } from "./comparison-report";
import { ExperimentPersistenceNotice, useExperimentWorkspace } from './experiment-workspace';
import { usage, seconds } from "./result-format";
import { BatchTaskList } from "./batch-task-list";
import { executeBatch, type BatchTask } from "./batch-tasks";
import { ToolsPage } from "./tools-page";
import { Week2AgentToolLab } from "./week2-agent-tool-lab";
import { createBuiltInToolRegistry } from "./tool-runtime";
import { UsersPage, sampleUsers, type MockUser } from "./users-page";
import { SessionListRequests } from './session-list-requests';
import { WorkerTemplates, type WorkerTemplate } from './worker-ui';
import { listWorkerRecords, workerFromRecord } from './worker-api';

const navigation = [
  { id: "lab", label: "Labs", icon: ScienceOutlined },
  { id: "agents", label: "Agents", icon: SmartToyOutlined },
  { id: "users", label: "Users", icon: PeopleOutline },
  { id: "tools", label: "Plugins", icon: ExtensionOutlined },
  { id: "worker", label: "Worker", icon: SettingsSuggestOutlined },
  { id: "scheduler", label: "Scheduler", icon: AccessTimeOutlined },
  { id: "settings", label: "Providers", icon: StorageOutlined },
  { id: "ai-configuration", label: "AI Configuration", icon: AccountTreeOutlined },
] as const;

type Page = (typeof navigation)[number]["id"];

function systemSettings(registry: ProviderRegistry, assignment?: AiModelAssignment): Settings {
  if (!assignment) return { model: "", maxTokens: 4096 };
  const { providerId: provider, modelId: model } = assignment;
  const defaults = provider === "openai" ? settings(model) : { model, maxTokens: 4096 };
  const limit = registry.capabilitiesFor(provider, model)?.maxOutputTokens;
  return { ...defaults, provider, maxTokens: Math.min(defaults.maxTokens, limit ?? defaults.maxTokens) };
}

export function LabsWeekTabs({ value, onChange }: { value: LabsWeek; onChange: (value: LabsWeek) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const icons = {week1:ScienceOutlined,week2:BuildOutlined,week3:ForumOutlined,week4:HubOutlined,week5:MenuBookOutlined};
  const current = laboratoryWeek(value);
  const Icon = icons[current.id];
  return (
    <>
      <Button id={`labs-${value}-tab`} variant="outlined" startIcon={<Icon />} endIcon={<ExpandMore />} aria-label={`Labs week: ${current.label}`} aria-haspopup="menu" aria-expanded={Boolean(anchor)} aria-controls={anchor ? "labs-week-menu" : undefined} onClick={(event) => setAnchor(event.currentTarget)} sx={{ whiteSpace: "nowrap" }}>
        {current.label}
      </Button>
      <Menu id="labs-week-menu" anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} MenuListProps={{ "aria-label": "Labs weeks" }}>
        {laboratoryWeeks.map((week) => {
          const WeekIcon = icons[week.id];
          return <MenuItem key={week.id} selected={value === week.id} onClick={() => { onChange(week.id); setAnchor(null); }}>
            <ListItemIcon><WeekIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{week.label}</ListItemText>
            {value === week.id && <Check color="primary" fontSize="small" aria-label="Selected" />}
          </MenuItem>;
        })}
      </Menu>
    </>
  );
}

function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

export function hasUnsavedAgentChanges(
  saved: Expert | null | undefined,
  draft: Expert | null | undefined,
  draftActive: boolean,
  inactiveIds: readonly string[],
): boolean {
  if (!saved || !draft) return false;
  return (
    JSON.stringify(draft) !== JSON.stringify(saved) ||
    draftActive === inactiveIds.includes(saved.id)
  );
}

function Section({
  title,
  children,
  actions,
  tinted = false,
}: {
  title?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  tinted?: boolean;
}) {
  return (
    <Paper
      component="section"
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        bgcolor: tinted
          ? (theme) => alpha(theme.palette.primary.main, 0.1)
          : undefined,
        borderColor: "divider",
      }}
    >
      {actions ? (
        <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={2}>
          <Typography variant="h5" component="h2">{title}</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>{actions}</Stack>
        </Stack>
      ) : title ? (
        <Typography variant="h5" component="h2" mb={2}>{title}</Typography>
      ) : null}
      {children}
    </Paper>
  );
}
export function App({
  adapter = respond,
  controller,
  registry: suppliedRegistry,
  initialGenerationSettings,
  initialEvaluatorSettings,
  getProviderKey,
}: {
  adapter?: Adapter;
  controller?: ConnectionController;
  registry?: ProviderRegistry;
  initialGenerationSettings?: Settings;
  initialEvaluatorSettings?: Settings;
  getProviderKey?: (provider: string) => string;
}) {
  const credentialStates = useSyncExternalStore(credentials.subscribe, credentials.getSnapshot, credentials.getSnapshot);
  useEffect(() => { credentials.start(); }, []);
  const [connectionController] = useState(
    () => controller || new ConnectionController(undefined, true),
  );
  const connectionState = useSyncExternalStore(
    connectionController.subscribe,
    connectionController.getSnapshot,
    connectionController.getSnapshot,
  );
  const { key, verification } = connectionState;
  const experiment = useExperimentWorkspace({generationSettings:initialGenerationSettings,evaluatorSettings:initialEvaluatorSettings,openAIModel:
    initialGenerationSettings?.provider === "openai"
      ? initialGenerationSettings.model
      : "gpt-5.6-terra"});
  const {openAIModel,generationSettings:generationBase,evaluatorSettings:evaluatorBase}=experiment.workspace;
  const setOpenAIModel=experiment.field('openAIModel'),setGenerationBase=experiment.field('generationSettings'),setEvaluatorBase=experiment.field('evaluatorSettings');
  const [registry] = useState(
    () => suppliedRegistry ?? createProviderRegistry(adapter),
  );
  const [aiConfiguration, setAiConfiguration] = useState<AiConfiguration>();
  const [aiConfigurationLoadError, setAiConfigurationLoadError] = useState(false);
  const [aiConfigurationLoadAttempt, setAiConfigurationLoadAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    const refresh = () => {
      setAiConfigurationLoadError(false);
      void requestAiConfiguration().then(value => {
        if (current) setAiConfiguration(previous => !previous || value.revision >= previous.revision ? value : previous);
      }).catch(() => {if (current) setAiConfigurationLoadError(true);});
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { current = false; window.removeEventListener("focus", refresh); };
  }, [aiConfigurationLoadAttempt]);
  useSyncExternalStore(registry.subscribe, registry.getSnapshot, registry.getSnapshot);
  useEffect(() => {
    const configured=registry.executionOptions().filter(({id})=>{
      if(!requiresProviderKey(id))return true;
      const status=credentialStates[id as keyof typeof credentialStates];
      // OpenAI's existing startup verification already performs GET /models.
      // Consume its successful cached result; do not automatically retry a failed check.
      if(id==='openai' && status?.verification!=='verified')return false;
      return status?.saved && !status.presencePending && status.verification!=='checking';
    }).map(({id})=>id);
    void registry.startDiscovery(configured);
  },[registry,credentialStates]);
  const [toolRegistry] = useState(() => createBuiltInToolRegistry());
  const [mockUsers] = useState<MockUser[]>(() => sampleUsers.map(user => ({...user, sessions:[...user.sessions]})));
  const [profileRevision, setProfileRevision] = useState(0);
  const [sessionsRevision, setSessionsRevision] = useState(0);
  const [week3SessionRequests] = useState(() => new SessionListRequests());
  const [openCodeKeys, setOpenCodeKeys] = useState<OpenCodeKeys>(() => ({
    "opencode-console": getProviderKey?.("opencode-console") ?? "",
  }));
  const [geminiKey, setGeminiKey] = useState("");
  const providerId = generationBase
    ? (generationBase.provider ?? "")
    : "openai";
  const model = generationModelFor(providerId, openAIModel, generationBase);
  const credential = Object.assign((id: string) =>
    id === "openai"
      ? connectionController.getKey()
      : id === "opencode-console"
        ? openCodeKeys[id]
        : (getProviderKey?.(id) ?? ""), {
    saved: (id: string) => (id === 'openai' || id === 'opencode-console') && credentialStates[id]?.saved === true && credentialStates[id]?.verification === 'verified',
  });
  const generationSettings = generationBase ?? systemSettings(registry, aiConfiguration?.assignments.architect);
  const architectProvider = generationSettings.provider ?? "";
  const evaluatorSettings = evaluatorBase ?? systemSettings(registry, aiConfiguration?.assignments.experimentEvaluator);
  const chatAssignment = aiConfiguration?.assignments.managerChat;
  const systemChat = chatAssignment ? { provider: chatAssignment.providerId, model: chatAssignment.modelId } : null;
  const [tab, navigate] = useState<Page>(() =>
    initialLabTab(credential(providerId), generationBase ?? { ...settings(model), provider: providerId }, registry),
  );
  const [workers, setWorkers] = useState<WorkerTemplate[]>([]);
  const [workerLoadError,setWorkerLoadError] = useState('');
  const [workerLoading,setWorkerLoading] = useState(true);
  const [workerLoadAttempt,setWorkerLoadAttempt] = useState(0);
  const editorOpen=tab==="worker";
  const [loadedEditor,setLoadedEditor]=useState(false);
  useEffect(()=>{let active=true;setWorkerLoading(true);setWorkerLoadError('');listWorkerRecords(editorOpen).then(items=>{if(active){setWorkers(items.map(workerFromRecord));setLoadedEditor(editorOpen);}}).catch(()=>{if(active)setWorkerLoadError('Could not load Worker templates.');}).finally(()=>{if(active)setWorkerLoading(false);});return()=>{active=false;};},[workerLoadAttempt,editorOpen]);
  const {experts,inactiveIds,excludedExpertIds,excludedTaskIds,runMode,tasks,evaluationCriteria}=experiment.workspace;
  const setExperts=experiment.field('experts'),setInactiveIds=experiment.field('inactiveIds'),setExcludedExpertIds=experiment.field('excludedExpertIds'),setExcludedTaskIds=experiment.field('excludedTaskIds'),setRunMode=experiment.field('runMode'),setTasks=experiment.field('tasks');
  const [labsTab, setLabsTab] = useState<LabsWeek>("week1");
  const dayLabel = tab === "lab" ? laboratoryWeek(labsTab).dayLabel : appConfig.dayLabel;
  useEffect(()=>{document.title=`${dayLabel} — ${appConfig.name}`;},[dayLabel]);
  const [knowledgeOpened, setKnowledgeOpened] = useState(false);
  const showSharedChat = labsTab === "week3" || labsTab === "week4";
  const [clearOpen, setClearOpen] = useState(false);
  const [addText, setAddText] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [creationHelpOpen, setCreationHelpOpen] = useState(false);
  const [pendingAgentAction, setPendingAgentAction] = useState<{
    id: string;
    kind: "select" | "duplicate";
  } | null>(null);
  const [agentToDeleteId, setAgentToDeleteId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Expert | null>(null);
  const [draftActive, setDraftActive] = useState(true);
  const [agentTab, setAgentTab] = useState<"general" | "params">("general");
  const [requireExpertModel, setRequireExpertModel] = useState(false);
  const [editorRevision, setEditorRevision] = useState(0);
  const editAgent = (expert: Expert | null) => {
    setEditorRevision((current) => current + 1);
    setRequireExpertModel(false);
    setAgentTab("general");
    setEditing(expert && expertEditDraft(expert));
    setDraftActive(!expert || !inactiveIds.includes(expert.id));
  };
  const openArchitect = () => {
    setCreationHelpOpen(false);
    setGenerationError("");
    setAddOpen(true);
  };
  const [generating, setGenerating] = useState(false);
  const generationLock = useRef(false);
  const [generationAttempts, setGenerationAttempts] = useState<Attempt[]>([]);
  const [generationError, setGenerationError] = useState("");
  const [batchRunning, setBatchRunning] = useState(false);
  const batchLock = useRef(false);
  const {runs,setRuns}=experiment;
  const allRuns = [...runs, ...experiment.historicalRuns];
  useEffect(()=>{editAgent(null);},[experiment.selected]);
  const [pendingRetry, setPendingRetry] = useState<PendingRetry>();
  const [runError, setRunError] = useState("");
  const [, redraw] = useState(0);
  const engine = useRef<Engine | null>(null);
  const checkpoint = useRef(experiment.checkpoint);checkpoint.current=experiment.checkpoint;
  if (!engine.current)
    engine.current = new Engine(
      () => redraw((n) => n + 1),
      adapter,
      {},
      registry,
      run => checkpoint.current(run),
    );
  const active = !!engine.current.active || batchRunning;
  const savedGenerationConnection = credential.saved(architectProvider);
  const useSavedGenerationKey = !credential(architectProvider).trim() && savedGenerationConnection;
  const generationProblem = !generationBase && !aiConfiguration ? "AI Configuration is unavailable." :
    generationReadiness(registry, generationSettings, !!credential(architectProvider).trim() || savedGenerationConnection);
  const activeExperts = experts.filter(
    (expert) => !inactiveIds.includes(expert.id),
  );
  const selectedExperts = activeExperts.filter(
    (expert) => !excludedExpertIds.includes(expert.id),
  );
  const selectedTasks = tasks.filter(
    (task) => !excludedTaskIds.includes(task.id),
  );
  const expertProblem = selectedExperts
    .map((expert) => {
      const resolved = resolveExpert(expert, model, providerId);
      return configurationProblem(registry, resolved, "Expert", false) ||
        (requiresProviderKey(resolved.provider!) && !credential(resolved.provider!).trim() && !credential.saved(resolved.provider!) ? `Connect or verify provider ${resolved.provider} in Providers.` : undefined);
    })
    .find(Boolean);
  const sharedDisabledReason = !experiment.selected || experiment.loading || experiment.error
    ? 'Wait for the durable workspace to load and resolve any persistence errors before running.'
    : active
    ? "An experiment or retry is active."
    : !selectedExperts.length
      ? "Select at least one active agent to run an experiment."
      : expertProblem || "";
  const taskReadiness = (candidateTasks: readonly BatchTask[]) => {
    if (sharedDisabledReason) return sharedDisabledReason;
    if (!candidateTasks.some(task => !!task.reference.trim())) return '';
    if (!evaluatorBase && !aiConfiguration) return 'AI Configuration is unavailable.';
    const evaluator = evaluatorSettings;
    return configurationProblem(registry, evaluator, 'Evaluator', true) ||
      (!evaluator.provider || (requiresProviderKey(evaluator.provider) && !credential(evaluator.provider).trim() && !credential.saved(evaluator.provider)) ? `Connect or verify provider ${evaluator.provider || '(not selected)'} in Providers.` : '');
  };
  const batchDisabledReason = taskReadiness(runMode === 'all' ? tasks : selectedTasks);
  const savedEditing = experts.find((agent) => agent.id === editing?.id);
  const editingDirty = hasUnsavedAgentChanges(
    savedEditing,
    editing,
    draftActive,
    inactiveIds,
  );
  function applyAgentAction({
    id,
    kind,
  }: NonNullable<typeof pendingAgentAction>) {
    if (kind === "duplicate") {
      const next = duplicateExpert(experts, id);
      const copy = next.find(
        (agent) => !experts.some((original) => original.id === agent.id),
      );
      if (!copy) return;
      setExperts(next);
      editAgent(copy);
    } else {
      const expert = experts.find((agent) => agent.id === id);
      if (expert) editAgent(expert);
    }
  }
  function requestAgentAction(action: NonNullable<typeof pendingAgentAction>) {
    if (action.kind === "select" && editing?.id === action.id) return;
    if (editingDirty) {
      setPendingAgentAction(action);
      return;
    }
    applyAgentAction(action);
  }
  const agentToDelete = experts.find((agent) => agent.id === agentToDeleteId);
  function deleteAgent(id: string) {
    setExperts((current) => current.filter((agent) => agent.id !== id));
    setInactiveIds((current) =>
      current.filter((inactiveId) => inactiveId !== id),
    );
    setExcludedExpertIds((current) =>
      current.filter((excludedId) => excludedId !== id),
    );
    if (editing?.id === id) editAgent(adjacentExpert(experts, id));
    setAgentToDeleteId(null);
  }
  async function generate() {
    if (generationLock.current || generationProblem) return;
    generationLock.current = true;
    setGenerating(true);
    setGenerationError("");
    let result: Awaited<ReturnType<typeof generateWithProvider>>;
    try {
      result = await generateWithProvider(
        registry,
        generationSettings,
        credential,
        addText,
        false,
        useSavedGenerationKey,
      );
    } catch {
      setGenerationError(
        "The selected provider, model, or credentials could not be used for generation.",
      );
      setGenerating(false);
      generationLock.current = false;
      return;
    }
    const a = { id: crypto.randomUUID(), ...result };
    if (a.status === "succeeded") {
      try {
        const generated = validateExperts(a.text, false, generationSettings);
        setExperts((current) => [...current, ...generated]);
        editAgent(generated[0]);
        setAddOpen(false);
        setAddText("");
      } catch {
        a.status = "failed";
        a.error =
          "The Architect returned malformed expert data. Existing experts are unchanged; retry generation.";
      }
    }
    setGenerationAttempts((v) => [...v, a]);
    if (a.status !== "succeeded")
      setGenerationError(a.error || "Generation failed");
    setGenerating(false);
    generationLock.current = false;
  }
  async function launchBatch(selectedTasks: readonly BatchTask[]) {
    if (
      taskReadiness(selectedTasks) ||
      !selectedTasks.length ||
      batchLock.current ||
      engine.current!.active
    )
      return;
    batchLock.current = true;
    setBatchRunning(true);
    setRunError("");
    const capturedExperts = structuredClone(selectedExperts);
    const capturedEvaluator = evaluatorSettings.provider
      ? structuredClone(evaluatorSettings)
      : undefined;
    try {
      await experiment.flush();
      await executeBatch(
        selectedTasks,
        (task) =>
          createRun(
            task.question,
            task.reference,
            capturedExperts,
            model,
            providerId,
            registry,
            capturedEvaluator,
            { id: task.id, version: task.version },
            evaluationCriteria,
          ),
        (run) => engine.current!.execute(run, credential),
        (run) => {
          setRuns((current) => [run, ...current]);
        },
      );
    } catch (error) {
      setRunError(
        error instanceof ConfigurationError
          ? error.message
          : "The batch could not be completed. Check the task and expert settings.",
      );
    } finally {
      batchLock.current = false;
      setBatchRunning(false);
    }
  }
  async function retrySavedRun(run: Run, index?: number, evaluationOnly=false) {
    if(batchLock.current || engine.current!.active)return;
    batchLock.current=true;setBatchRunning(true);setRunError('');
    if(index !== undefined && run.results[index])setPendingRetry({runId:run.id,resultId:run.results[index].id,attempt:run.results[index].attempts.length+1,startedAt:Date.now()});
    try {await experiment.flush();await engine.current!.execute(run,credential,index,evaluationOnly);}
    catch {setRunError('The run could not be saved or completed. Resolve the persistence error before retrying.');}
    finally {batchLock.current=false;setBatchRunning(false);setPendingRetry(undefined);}
  }
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <WorkspaceShell pages={navigation} selected={tab} onSelect={navigate} dayLabel={dayLabel}
        providerProblem={Object.values(credentialStates).some(configuredProviderProblem)}>
        <Box role="tabpanel" id="panel-lab" aria-labelledby="tab-lab" hidden={tab !== "lab"}>
          <Stack spacing={2} useFlexGap>
            <WorkspaceHeaderSlot module="lab" area="selector">
              <LabsWeekTabs value={labsTab} onChange={week => {
                if (week === "week5") setKnowledgeOpened(true);
                setLabsTab(week);
              }} />
            </WorkspaceHeaderSlot>
            <Box
              role="tabpanel"
              aria-labelledby="labs-week1-tab"
              hidden={labsTab !== "week1"}
            >
              <Stack spacing={2}>
                {experiment.error && <ExperimentPersistenceNotice state={experiment}/>}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "minmax(0, 1fr)",
                      md: "minmax(250px, 1fr) minmax(0, 3fr)",
                    },
                    gap: 2,
                    alignItems: "start",
                  }}
                >
                  <Stack spacing={2}>
                    <Section title={`Tasks (${tasks.length})`}>
                      <BatchTaskList
                        tasks={tasks}
                        onChange={setTasks}
                        active={active}
                        onRunTask={(task) => void launchBatch([task])}
                        disabledReason={sharedDisabledReason}
                        taskDisabledReason={(task) => taskReadiness([task])}
                        selection={{
                          excludedIds: excludedTaskIds,
                          onToggle: (id) =>
                            setExcludedTaskIds((current) => toggleId(current, id)),
                        }}
                      />
                    </Section>
                    <Box component="details">
                      <Typography component="summary" sx={{cursor:'pointer'}}>Evaluator settings</Typography>
                      <Stack spacing={2} sx={{mt:2}}>
                        <ProviderField registry={registry} value={evaluatorSettings.provider??''} onChange={provider=>setEvaluatorBase({provider,model:'',maxTokens:4096})}/>
                        <ModelField label="Evaluator model" registry={registry} providerId={evaluatorSettings.provider} value={evaluatorSettings.model} onChange={model=>setEvaluatorBase({...evaluatorSettings,model})}/>
                        {evaluatorSettings.provider==='ollama' && <OllamaParameters model={registry.get('ollama')?.ollamaModel?.(evaluatorSettings.model)} settings={evaluatorSettings} onChange={setEvaluatorBase}/>}
                        <TextField label="Evaluation criteria (optional)" multiline minRows={2} value={evaluationCriteria} disabled={active} onChange={event=>experiment.field('evaluationCriteria')(event.target.value)}/>
                      </Stack>
                    </Box>
                    <Section title="Run Mode">
                      <RadioGroup
                        aria-label="Run Mode"
                        value={runMode}
                        onChange={(_, value) =>
                          setRunMode(value === "all" ? "all" : "selected")
                        }
                      >
                        <FormControlLabel
                          value="selected"
                          control={<Radio />}
                          label={`Run selected tasks (${selectedTasks.length})`}
                          disabled={active}
                        />
                        <FormControlLabel
                          value="all"
                          control={<Radio />}
                          label={`Run all tasks (${tasks.length})`}
                          disabled={active}
                        />
                      </RadioGroup>
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<PlayArrow />}
                        sx={{ mt: 1.5, py: 1.15 }}
                        disabled={
                          !!batchDisabledReason ||
                          !(runMode === "all" ? tasks : selectedTasks).length
                        }
                        onClick={() =>
                          void launchBatch(
                            runMode === "all" ? tasks : selectedTasks,
                          )
                        }
                      >
                        Run Experiment
                      </Button>
                      {batchRunning && (
                        <Typography variant="body2" role="status" mt={1}>
                          Running tasks in order…
                        </Typography>
                      )}
                      {batchDisabledReason && !active && (
                        <Typography variant="body2" color="text.secondary" mt={1}>
                          {batchDisabledReason}
                        </Typography>
                      )}
                      {runError && (
                        <Alert severity="error" sx={{ mt: 1 }}>
                          {runError}
                        </Alert>
                      )}
                    </Section>
                  </Stack>
                  <Stack spacing={2} sx={{ minWidth: 0 }}>
                    <Section title="Experiment Setup" actions={<>
                      <ComparisonReport runs={allRuns} buttonLabel="Open Full Report" />
                      <Button
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteOutline />}
                        disabled={active || !runs.length}
                        onClick={() => setClearOpen(true)}
                      >
                        Clear Results
                      </Button>
                    </>}>
                      <Typography color="text.secondary" sx={{ mb: 1 }}>
                        Select the agents to run the chosen tasks.
                      </Typography>
                      <Stack
                        direction="row"
                        gap={1}
                        flexWrap="wrap"
                        alignItems="center"
                      >
                        {activeExperts.map((expert) => (
                          <Paper
                            key={expert.id}
                            variant="outlined"
                            sx={{
                              px: 1,
                              bgcolor: "background.paper",
                              borderColor: excludedExpertIds.includes(expert.id) ? 'divider' : 'primary.main',
                            }}
                          >
                            <FormControlLabel
                              sx={{ m: 0, pr: 0.5, overflowWrap: "anywhere" }}
                              control={
                                <Checkbox
                                  size="small"
                                  checked={!excludedExpertIds.includes(expert.id)}
                                  disabled={active}
                                  onChange={() =>
                                    setExcludedExpertIds((current) =>
                                      toggleId(current, expert.id),
                                    )
                                  }
                                />
                              }
                              label={expert.name}
                            />
                          </Paper>
                        ))}
                        {!activeExperts.length && (
                          <Typography variant="body2" color="text.secondary">
                            No active agents.
                          </Typography>
                        )}
                        <Button
                          variant="outlined"
                          startIcon={<Add />}
                          onClick={() => navigate("agents")}
                        >
                          Manage Agents
                        </Button>
                      </Stack>
                    </Section>
                    <Section>
                      <ExperimentResults pendingRetry={pendingRetry} key={experiment.selected} runs={allRuns} onDelete={experiment.deleteRun} renderRun={(run,resultIds,onDelete,onDetailsOpen)=>(
                          <RunView
                            key={run.id}
                            run={run}
                            resultIds={resultIds}
                            pendingRetry={pendingRetry?.runId === run.id ? pendingRetry : undefined}
                            onDetailsOpen={onDetailsOpen}
                            onDelete={experiment.historicalRuns.includes(run) ? undefined : onDelete}
                            disabled={active || experiment.historicalRuns.includes(run)}
                            historical={experiment.historicalRuns.includes(run)}
                            credential={credential}
                            registry={registry}
                            refresh={() => {redraw(n=>n+1);void experiment.checkpoint(run).catch(()=>{});}}
                            retry={(index) =>
                              void retrySavedRun(run, index)
                            }
                            retryEvaluation={() =>
                              void retrySavedRun(
                                run,
                                undefined,
                                true,
                              )
                            }
                          />
                        )}/>
                    </Section>
                  </Stack>
                </Box>
              </Stack>
            </Box>
            <Box
              role="tabpanel"
              aria-labelledby="labs-week2-tab"
              hidden={labsTab !== "week2"}
            >
              <Week2AgentToolLab
                mockUsers={mockUsers}
                workers={workers}
                profileRevision={profileRevision}
                sessionsRevision={sessionsRevision} onSessionsChanged={()=>setSessionsRevision(current=>current+1)}
                toolRegistry={toolRegistry}
                registry={registry}
                openAIModel={openAIModel}
                systemModel={systemChat}
                onOpenAIModelChange={setOpenAIModel}
                openAIKey={key}
                openCodeKeys={openCodeKeys}
              />
            </Box>
            <Box
              role="tabpanel"
              id="labs-chat-panel"
              aria-labelledby={labsTab === "week4" ? "labs-week4-tab" : "labs-week3-tab"}
              hidden={!showSharedChat}
            >
              <Week2AgentToolLab
                week3
                week4={tab === "lab" && labsTab === "week4"}
                workers={workers}
                profileRevision={profileRevision}
                sessionListRequests={week3SessionRequests}
                sessionsRevision={sessionsRevision}
                onSessionsChanged={() => setSessionsRevision(current => current + 1)}
                onProfilesChanged={() => setProfileRevision(current => current + 1)}
                toolRegistry={toolRegistry}
                registry={registry}
                openAIModel={openAIModel}
                systemModel={systemChat}
                onOpenAIModelChange={setOpenAIModel}
                openAIKey={key}
                openCodeKeys={openCodeKeys}
              />
            </Box>
            <Box role="tabpanel" id="labs-knowledge-panel" aria-labelledby="labs-week5-tab" hidden={labsTab !== "week5"}>
              {knowledgeOpened && <KnowledgeBaseWorkspace registry={registry} defaultModel={openAIModel} answerAssignment={aiConfiguration?.assignments.knowledgeAnswer ?? null} embeddingAssignment={aiConfiguration?.assignments.embeddings ?? null} active={tab === "lab" && labsTab === "week5"} chat={<Week2AgentToolLab week3 week4 conversationalRag workers={workers} profileRevision={profileRevision} sessionsRevision={sessionsRevision} onSessionsChanged={()=>setSessionsRevision(current=>current+1)} onProfilesChanged={()=>setProfileRevision(current=>current+1)} toolRegistry={toolRegistry} registry={registry} openAIModel={openAIModel} systemModel={systemChat} onOpenAIModelChange={setOpenAIModel} openAIKey={key} openCodeKeys={openCodeKeys}/>} />}
            </Box>
            <Typography hidden={labsTab === "week5"} variant="caption" color="text.secondary">
              Named {laboratoryWeek("week1").label} experiments save agent configurations and run history to the local database. {laboratoryWeek("week2").label} conversation history is saved locally.
              Verification and retries may consume tokens.
            </Typography>
          </Stack>
        </Box>

        <Box role="tabpanel" id="panel-ai-configuration" aria-labelledby="tab-ai-configuration" hidden={tab !== "ai-configuration"}>
          {tab === "ai-configuration" && (aiConfiguration
            ? <AiConfigurationPage configuration={aiConfiguration} registry={registry} onChange={value =>
                setAiConfiguration(previous => !previous || value.revision >= previous.revision ? value : previous)} />
            : aiConfigurationLoadError
              ? <Alert severity="error" action={<Button color="inherit" onClick={() => setAiConfigurationLoadAttempt(value => value + 1)}>Retry</Button>}>Could not load AI Configuration.</Alert>
              : <Typography role="status">Loading AI Configuration…</Typography>)}
        </Box>

        <Box
          role="tabpanel"
          id="panel-agents"
          aria-labelledby="tab-agents"
          hidden={tab !== "agents"}
        >
          <Stack spacing={2}>
            {experts.length === 0 ? (
              <Paper variant="outlined" sx={{ px: 2, py: { xs: 6, md: 10 } }}>
                <Stack alignItems="center" spacing={1.5} textAlign="center">
                  <SmartToyOutlined color="primary" />
                  <Typography variant="h5" component="h2">
                    No agents yet
                  </Typography>
                  <Typography color="text.secondary">
                    Create your first agent to start building your team.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    disabled={generating}
                    onClick={openArchitect}
                  >
                    Add Agent
                  </Button>
                </Stack>
              </Paper>
            ) : (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "minmax(0, 1fr)",
                    md: "minmax(240px, 27%) minmax(0, 1fr)",
                  },
                  gap: 2,
                  alignItems: "start",
                }}
              >
                <Section title={`Agents (${experts.length})`}>
                  <List disablePadding aria-label="Agents">
                    {experts.map((expert) => (
                      <ListItem
                        key={expert.id}
                        disablePadding
                        sx={{ alignItems: "flex-start" }}
                      >
                        <ListItemButton
                          selected={editing?.id === expert.id}
                          aria-current={
                            editing?.id === expert.id ? "true" : undefined
                          }
                          onClick={() =>
                            requestAgentAction({
                              id: expert.id,
                              kind: "select",
                            })
                          }
                          sx={{
                            minWidth: 0,
                            px: 1,
                            borderRadius: 2,
                            my: 0.5,
                          }}
                        >
                          <ListItemIcon sx={{ minWidth: 30 }}>
                            <SmartToyOutlined
                              color="primary"
                              fontSize="small"
                            />
                          </ListItemIcon>
                          <ListItemText
                            primary={expert.name}
                            secondary={expert.roleLabel}
                            sx={{ overflowWrap: "anywhere" }}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                  <WorkspaceHeaderSlot module="agents" area="actions">
                    <Button
                      variant="outlined"
                      startIcon={<Add />}
                      size="small"
                      disabled={generating}
                      onClick={openArchitect}
                    >
                      Add New Agent
                    </Button>
                  </WorkspaceHeaderSlot>
                </Section>
                <Stack spacing={1.5} sx={{ minWidth: 0 }}>
                  <Stack
                    direction="row"
                    flexWrap="wrap"
                    gap={1}
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography
                      variant="h4"
                      component="h2"
                      sx={{ display: "flex", alignItems: "center", gap: 1 }}
                    >
                      <SmartToyOutlined color="primary" />{" "}
                      {editing?.name ?? "Agent"}
                    </Typography>
                  </Stack>
                  {editing && (
                    <Paper variant="outlined" sx={{ minWidth: 0 }}>
                      <Stack direction="row" alignItems="center" justifyContent="flex-end" sx={{ px: 1, borderBottom: 1, borderColor: "divider", minWidth: 0 }}>
                        <WorkspaceHeaderSlot module="agents" area="navigation">
                          <WorkspaceTabs
                            value={agentTab}
                            onChange={(_, next: "general" | "params") =>
                              setAgentTab(next)
                            }
                            aria-label="Agent details"
                            sx={{ minWidth: 0 }}
                          >
                            <WorkspaceTab
                              id="agent-general-tab"
                              aria-controls="agent-general-panel"
                              value="general"
                              icon={<SmartToyOutlined fontSize="small" />} label="General"
                            />
                            <WorkspaceTab
                              id="agent-params-tab"
                              aria-controls="agent-params-panel"
                              value="params"
                              icon={<TuneOutlined fontSize="small" />} label="Params"
                            />
                          </WorkspaceTabs>
                        </WorkspaceHeaderSlot>
                        <Stack direction="row" sx={{ flexShrink: 0 }}>
                          <Tooltip title="Duplicate agent">
                            <IconButton size="small" aria-label="Duplicate agent" onClick={() => requestAgentAction({ id: editing.id, kind: "duplicate" })}>
                              <ContentCopyOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete agent">
                            <IconButton size="small" color="error" aria-label="Delete agent" onClick={() => setAgentToDeleteId(editing.id)}>
                              <DeleteOutline fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </Stack>
                      <Box sx={{ p: { xs: 2, md: 3 } }} key={editorRevision}>
                        <Box
                          role="tabpanel"
                          id="agent-general-panel"
                          aria-labelledby="agent-general-tab"
                          hidden={agentTab !== "general"}
                        >
                          <Stack spacing={2}>
                            <TextField
                              label="Name"
                              required
                              value={editing.name}
                              onChange={(e) =>
                                setEditing({ ...editing, name: e.target.value })
                              }
                            />
                            <TextField
                              label="Role"
                              value={editing.roleLabel ?? ""}
                              onChange={(event) =>
                                setEditing({
                                  ...editing,
                                  roleLabel: event.target.value,
                                })
                              }
                            />
                            <TextField
                              label="Description"
                              required
                              multiline
                              rows={5}
                              sx={{
                                "& textarea:not([aria-hidden='true'])": {
                                  overflowY: "auto",
                                },
                              }}
                              value={editing.rolePrompt}
                              onChange={(event) =>
                                setEditing({
                                  ...editing,
                                  rolePrompt: event.target.value,
                                })
                              }
                              helperText="These instructions define the agent’s role in an experiment."
                            />
                            <Stack
                              direction={{ xs: "column", sm: "row" }}
                              gap={2}
                              sx={{ "& > *": { flex: 1 } }}
                            >
                              <ProviderField registry={registry} value={editing.provider??""}
                                onChange={id=>{if(id!==editing.provider)setRequireExpertModel(true);setEditing(selectExpertProvider(editing,id));}}/>


                              <ModelField
                                registry={registry}
                                providerId={editing.provider}
                                label="Model"
                                value={editing.model}
                                inherit={
                                  !requireExpertModel &&
                                  !!editing.provider &&
                                  editing.provider === providerId
                                }
                                onChange={(v) => {
                                  setRequireExpertModel(false);
                                  setEditing({
                                    ...editing,
                                    model: v,
                                  });
                                }}
                              />
                            </Stack>
                            {(editing.provider === "opencode-console") &&
                              !registry.capabilitiesFor(
                                editing.provider,
                                editing.model,
                              ) && (
                                <Alert severity="info">
                                  Model capabilities must be discovered before
                                  execution.
                                </Alert>
                              )}
                            <FormControlLabel
                              control={
                                <Switch
                                  checked={draftActive}
                                  onChange={(_, checked) =>
                                    setDraftActive(checked)
                                  }
                                />
                              }
                              label="Active (available in experiments)"
                            />
                          </Stack>
                        </Box>
                        <Box
                          role="tabpanel"
                          id="agent-params-panel"
                          aria-labelledby="agent-params-tab"
                          hidden={agentTab !== "params"}
                        >
                          <Stack spacing={2}>
                            <Box>
                              <Typography variant="subtitle1" fontWeight={700}>
                                API Parameters
                              </Typography>
                              {editing.provider === "ollama" ? <OllamaParameters model={registry.get("ollama")?.ollamaModel?.(resolveExpert(editing,model,providerId).model)} settings={editing} onChange={settings=>setEditing({...editing,...settings})}/> : editing.provider === "opencode-console" ? (
                                <ConsoleParameterEditor
                                  key={editing.id}
                                  parameters={editing.parameters ?? []}
                                  onChange={(parameters) =>
                                    setEditing({ ...editing, parameters })
                                  }
                                />
                              ) : (
                                <ParameterEditor
                                  parameters={editing.parameters ?? []}
                                  onChange={(parameters) =>
                                    setEditing({ ...editing, parameters })
                                  }
                                />
                              )}
                            </Box>
                            <Box component="details" hidden={editing.provider === "ollama"}>
                              <Typography
                                component="summary"
                                variant="body2"
                                sx={{ cursor: "pointer", mb: 1 }}
                              >
                                Model reasoning setting
                              </Typography>
                              {(!!editing.reasoning ||
                                !!registry.capabilitiesFor(
                                  editing.provider,
                                  resolveExpert(editing, model, providerId)
                                    .model,
                                )?.reasoningEfforts?.length) && (
                                <TextField
                                  select
                                  label="Reasoning"
                                  error={
                                    !!editing.reasoning &&
                                    !registry
                                      .capabilitiesFor(
                                        editing.provider,
                                        resolveExpert(
                                          editing,
                                          model,
                                          providerId,
                                        ).model,
                                      )
                                      ?.reasoningEfforts?.includes(
                                        editing.reasoning,
                                      )
                                  }
                                  helperText={
                                    editing.reasoning &&
                                    !registry
                                      .capabilitiesFor(
                                        editing.provider,
                                        resolveExpert(
                                          editing,
                                          model,
                                          providerId,
                                        ).model,
                                      )
                                      ?.reasoningEfforts?.includes(
                                        editing.reasoning,
                                      )
                                      ? "Choose a reasoning level supported by the selected model."
                                      : undefined
                                  }
                                  value={editing.reasoning || ""}
                                  onChange={(e) =>
                                    setEditing({
                                      ...editing,
                                      reasoning: e.target.value,
                                    })
                                  }
                                >
                                  <MenuItem value="">Unspecified</MenuItem>
                                  {editing.reasoning &&
                                    !registry
                                      .capabilitiesFor(
                                        editing.provider,
                                        resolveExpert(
                                          editing,
                                          model,
                                          providerId,
                                        ).model,
                                      )
                                      ?.reasoningEfforts?.includes(
                                        editing.reasoning,
                                      ) && (
                                      <MenuItem
                                        value={editing.reasoning}
                                        disabled
                                      >
                                        {statusLabel(editing.reasoning)}{" "}
                                        (unsupported for selected model)
                                      </MenuItem>
                                    )}
                                  {registry
                                    .capabilitiesFor(
                                      editing.provider,
                                      resolveExpert(editing, model, providerId)
                                        .model,
                                    )
                                    ?.reasoningEfforts?.map((v) => (
                                      <MenuItem key={v} value={v}>
                                        {statusLabel(v)}
                                      </MenuItem>
                                    ))}
                                </TextField>
                              )}
                            </Box>
                          </Stack>
                        </Box>
                        <Stack
                          direction="row"
                          flexWrap="wrap"
                          justifyContent="flex-end"
                          gap={1}
                          sx={{ mt: 2 }}
                        >
                          {((requireExpertModel && !editing.model) ||
                            expertSettingsError(
                              editing,
                              model,
                              registry,
                              providerId,
                            )) && (
                            <Typography
                              role="status"
                              color="error"
                              variant="body2"
                              sx={{ flexBasis: "100%" }}
                            >
                              {requireExpertModel && !editing.model
                                ? "Select a model for the selected provider."
                                : expertSettingsError(
                                    editing,
                                    model,
                                    registry,
                                    providerId,
                                  )}
                            </Typography>
                          )}
                          <Button
                            onClick={() =>
                              editAgent(
                                experts.find(
                                  (agent) => agent.id === editing.id,
                                ) ?? null,
                              )
                            }
                          >
                            Cancel Changes
                          </Button>
                          <Button
                            variant="contained"
                            disabled={
                              !editingDirty ||
                              (requireExpertModel && !editing.model) ||
                              !!expertSettingsError(
                                editing,
                                model,
                                registry,
                                providerId,
                              )
                            }
                            onClick={() => {
                              setExperts((current) =>
                                current.map((agent) =>
                                  agent.id === editing.id
                                    ? structuredClone(editing)
                                    : agent,
                                ),
                              );
                              setInactiveIds((current) => {
                                const wasActive = !current.includes(editing.id);
                                return wasActive === draftActive
                                  ? current
                                  : toggleId(current, editing.id);
                              });
                            }}
                          >
                            Save
                          </Button>
                        </Stack>
                      </Box>
                    </Paper>
                  )}
                </Stack>
              </Box>
            )}
            {generationAttempts.length > 0 && (
              <Typography variant="caption" color="text.secondary">
                Architect usage: {usage(generationAttempts)} ·{" "}
                {seconds(
                  generationAttempts.reduce(
                    (total, attempt) => total + attempt.ms,
                    0,
                  ),
                )}
              </Typography>
            )}
          </Stack>
        </Box>
        <Box
          role="tabpanel"
          id="panel-users"
          aria-labelledby="tab-users"
          hidden={tab !== "users"}
        >
          <UsersPage sessionsRevision={sessionsRevision} profilesRevision={profileRevision} onProfileMutationStart={()=>week3SessionRequests.invalidate()} onProfileMutationSettled={()=>{week3SessionRequests.invalidate();setProfileRevision(current=>current+1);setSessionsRevision(current=>current+1);}} onProfilesChanged={()=>{week3SessionRequests.invalidate();setProfileRevision(current=>current+1);setSessionsRevision(current=>current+1);}} />
        </Box>
        <Box
          role="tabpanel"
          id="panel-tools"
          aria-labelledby="tab-tools"
          hidden={tab !== "tools"}
        >
          <ToolsPage visible={tab === "tools"} agents={experts} toolRegistry={toolRegistry} />
        </Box>
        <Box
          role="tabpanel"
          id="panel-worker"
          aria-labelledby="tab-worker"
          hidden={tab !== "worker"}
        >
          {!editorOpen ? null : workerLoading ? <Typography role="status">Loading Worker templates…</Typography> : workerLoadError ? <Alert severity="error" action={<Button onClick={()=>setWorkerLoadAttempt(n=>n+1)}>Retry</Button>}>{workerLoadError}</Alert> : !loadedEditor ? null : <WorkerTemplates workers={workers} onChange={setWorkers} />}
        </Box>
        <Box role="tabpanel" id="panel-scheduler" aria-labelledby="tab-scheduler" hidden={tab !== "scheduler"}>
          {tab === "scheduler" && <SchedulerWorkspace registry={registry} />}
        </Box>
        <Box
          role="tabpanel"
          id="panel-settings"
          aria-labelledby="tab-settings"
          hidden={tab !== "settings"}
        >
          <Providers
            model={openAIModel}
            openAIKeyPresent={!!key.trim()}
            registry={registry}
            adapter={adapter}
            keys={{ openai: key, ...openCodeKeys, gemini: geminiKey }}
            referencedProviders={experts.flatMap((expert) =>
              expert.provider ? [expert.provider] : [],
            )}
            onDiscovery={() => redraw((n) => n + 1)}
            onSaveBuiltin={(id, value, selectedModel, verified) => {
              if (id === "openai") {
                if (value !== connectionController.getKey())
                  connectionController.updateKey(value);
                if (selectedModel && selectedModel !== openAIModel) {
                  connectionController.invalidate();
                  setOpenAIModel(selectedModel);
                }
                if (verified) connectionController.adoptVerified(value);
                else if (verification !== "unverified")
                  connectionController.invalidate();
              } else if (id === "gemini") setGeminiKey(value);
              else setOpenCodeKeys((current) => ({ ...current, [id]: value }));
            }}
          />
        </Box>

        <Dialog
          open={clearOpen}
          onClose={() => {if(!experiment.saving)setClearOpen(false);}}
          aria-labelledby="clear-results-title"
        >
          <DialogTitle id="clear-results-title">Clear Results?</DialogTitle>
          <DialogContent>
            <Typography>
              Delete all {runs.length} current runs and their results? Earlier experiment history, expert configurations and tasks will be kept.
            </Typography>
            {experiment.error && <Alert severity="error">{experiment.error}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button disabled={!!experiment.saving} onClick={() => setClearOpen(false)}>Cancel</Button>
            <Button
              color="error"
              variant="contained"
              disabled={active || !!experiment.saving}
              onClick={() => {
                void experiment.clear().then(()=>{setRunError("");setClearOpen(false);}).catch(()=>{});
              }}
            >
              Clear Results
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={addOpen}
          onClose={() => {
            if (!generating) setAddOpen(false);
          }}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>
            Add Agent
            <IconButton
              aria-label="Close Add Agent"
              disabled={!!generating}
              onClick={() => setAddOpen(false)}
              sx={{ float: "right" }}
            >
              <Close />
            </IconButton>
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{my:2}}>
              <Typography variant="subtitle2">Agent generation model</Typography>
              <ProviderField registry={registry} value={architectProvider} onChange={provider=>setGenerationBase({provider,model:'',maxTokens:4096})}/>
              <ModelField label="Generation model" registry={registry} providerId={architectProvider} value={generationSettings.model} onChange={model=>{setGenerationBase({...generationSettings,model});if(architectProvider==='openai')setOpenAIModel(model);}}/>
              {architectProvider==='ollama' && <OllamaParameters model={registry.get('ollama')?.ollamaModel?.(generationSettings.model)} settings={generationSettings} onChange={setGenerationBase}/>}
            </Stack>
            <Stack
              direction="row"
              spacing={0.5}
              alignItems="center"
              sx={{ mb: 1 }}
            >
              <Typography
                component="label"
                htmlFor="agent-instructions"
                variant="subtitle2"
              >
                Describe one or more agents...
              </Typography>
              <Tooltip
                open={creationHelpOpen}
                onOpen={() => setCreationHelpOpen(true)}
                onClose={() => setCreationHelpOpen(false)}
                describeChild
                title={
                  <Box>
                    <Typography variant="subtitle2">
                      How to create agents
                    </Typography>
                    <Typography variant="caption" component="p">
                      Describe one or more agents in natural language. The
                      Architect will determine how many agents to create.
                    </Typography>
                    <Box component="ul" sx={{ my: 0.5, pl: 2 }}>
                      <li>Create a philosopher agent.</li>
                      <li>
                        Create two agents: a mathematician and a philosopher.
                        Give each a distinct role and expertise.
                      </li>
                    </Box>
                  </Box>
                }
              >
                <IconButton
                  size="small"
                  aria-label="How to create agents"
                  onClick={() => setCreationHelpOpen(true)}
                >
                  <InfoOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
            <TextField
              id="agent-instructions"
              autoFocus
              multiline
              minRows={4}
              disabled={generating}
              value={addText}
              onChange={(event) => setAddText(event.target.value)}
            />
            {generationError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {generationError}
              </Alert>
            )}
            {generationProblem ? (
              <Alert severity="info" sx={{ mt: 2 }}>
                {generationProblem}
              </Alert>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button disabled={!!generating} onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="contained"
              disabled={!!generating || !addText.trim() || !!generationProblem}
              onClick={() => void generate()}
            >
              {generating ? "Generating…" : "Create Agents"}
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={pendingAgentAction !== null}
          onClose={() => setPendingAgentAction(null)}
          aria-labelledby="switch-agent-title"
        >
          <DialogTitle id="switch-agent-title">
            Discard unsaved agent changes?
          </DialogTitle>
          <DialogContent>
            <Typography>
              Opening another agent will discard changes to the current draft.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button autoFocus onClick={() => setPendingAgentAction(null)}>
              Keep Editing
            </Button>
            <Button
              onClick={() => {
                if (pendingAgentAction) applyAgentAction(pendingAgentAction);
                setPendingAgentAction(null);
              }}
            >
              Discard and Switch
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={!!agentToDelete}
          onClose={() => setAgentToDeleteId(null)}
          aria-labelledby="delete-agent-title"
        >
          <DialogTitle id="delete-agent-title">Delete agent?</DialogTitle>
          <DialogContent>
            <Typography>Remove {agentToDelete?.name} from the team?</Typography>
          </DialogContent>
          <DialogActions>
            <Button autoFocus onClick={() => setAgentToDeleteId(null)}>
              Cancel
            </Button>
            <Button
              color="error"
              onClick={() => {
                if (agentToDelete) deleteAgent(agentToDelete.id);
              }}
            >
              Delete agent
            </Button>
          </DialogActions>
        </Dialog>
      </WorkspaceShell>
    </ThemeProvider>
  );
}
