import {executionReporter,type ExecutionObserver} from "./execution-stream-client";
import type {ExecutionListener,ProviderStreaming} from "./execution-events";
import { requiresProviderKey } from "./active-providers";
import { requestCost } from "./request-cost";
import {
  last,
  evaluationRequested,
  resolveExpert,
  type Run,
  type Expert,
  type Settings,
  type Attempt,
} from "./models";
import { validateModelConfiguration, type ProviderRegistry } from "./provider-registry";
import { modelParameterDefinitions, modelParameterProblem } from "./model-parameters";
import { executeWithSavedProvider } from './saved-provider-execution';
import {
  evaluationSchema,
  validateEvaluation,
  evaluatorInstructions,
} from "./evaluation";
function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}
export class ConfigurationError extends Error {}
function sanitizedConfigText(value: string, config?: Settings): string {
  let text = value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/bearer\s+[^\s,;]+/gi, "Bearer [redacted]")
    .replace(/(?:sk-|ghp_|opencode-)[a-zA-Z0-9_-]{8,}/gi, "[redacted]")
    .replace(
      /(authorization|api[_-]?key|token|password|secret|credential)["']?\s*[=:]\s*["']?[^\s,;"']+/gi,
      "$1=[redacted]",
    )
    .replace(/https?:\/\/[^\s/@:]+:[^\s/@]+@/gi, "https://[redacted]@");
  for (const parameter of config?.parameters ?? []) {
    if (parameter.value.length >= 4)
      text = text.split(parameter.value).join("[redacted]");
  }
  return text.slice(0, 400);
}
export function configurationProblem(
  registry: ProviderRegistry,
  config: Settings,
  role: string,
  structured: boolean,
): string | undefined {
  if (!config.provider?.trim())
    return `${role}: provider identity is required.`;
  if (!config.model.trim())
    return `${role}: select a model configured for provider ${sanitizedConfigText(config.provider, config)}.`;
  const context = `${role} (provider ${sanitizedConfigText(config.provider, config)}, model ${sanitizedConfigText(config.model, config)})`;
  const provider = registry.get(config.provider);
  if (!provider) return `${context}: unsupported provider.`;
  let invalid: string | undefined;
  try {
    invalid = validateModelConfiguration(provider, config);
  } catch {
    return `${context}: provider validation failed.`;
  }
  if (invalid) return `${context}: ${sanitizedConfigText(invalid, config)}`;
  if (
    structured &&
    provider.capabilities(config.model)?.structuredOutput !== true
  )
    return `${context}: structured output support is unknown or unsupported.`;
  return undefined;
}
export function createRun(
  question: string,
  reference: string,
  experts: Expert[],
  defaultModel: string,
  defaultProvider: string,
  registry: ProviderRegistry,
  evaluatorSettings: Settings,
  policy: "current-v1",
  batchTask?: Readonly<{ id: string; version: number }>,
  evaluationCriteria?: string,
): Run {
  if (policy !== "current-v1")
    throw new Error("Current validation policy is required for new runs.");
  if (!question.trim()) throw new ConfigurationError("Enter a question.");
  if (!experts.length) throw new ConfigurationError("Add at least one expert.");
  if (experts.some((expert) => !expert.provider))
    throw new ConfigurationError(
      "Provider identity is required for new configurations.",
    );
  if (!evaluatorSettings.provider)
    throw new ConfigurationError("Evaluator provider identity is required.");
  const resolved = experts.map((expert) =>
    resolveExpert(expert, defaultModel, defaultProvider),
  );
  const evaluator = { ...evaluatorSettings };
  for (const expert of resolved) {
    const problem = configurationProblem(registry, expert, "Expert", false);
    if (problem) throw new ConfigurationError(problem);
  }
  const evaluatorProblem = reference.trim() && configurationProblem(
    registry,
    evaluator,
    "Evaluator",
    true,
  );
  if (evaluatorProblem) throw new ConfigurationError(evaluatorProblem);
  const snapshot = freeze(
    structuredClone({
      validationPolicy: policy,
      providerEndpoints: Object.fromEntries([...new Set([...resolved.map((e) => e.provider!), evaluator.provider!])].flatMap((id) => {
        const endpoint = registry.endpointFor(id);
        return endpoint ? [[id, endpoint]] : [];
      })),
      question,
      reference,
      ...(batchTask ? { batchTask } : {}),
      evaluationRequested: !!reference.trim(),
      ...(evaluationCriteria ? {evaluationCriteria} : {}),
      experts: resolved,
      evaluator,
    }),
  );
  return {
    id: crypto.randomUUID(),
    snapshot,
    results: snapshot.experts.map((expert) => ({
      id: crypto.randomUUID(),
      expert,
      attempts: [],
    })),
    evaluations: [],
    evaluationStatus: reference.trim() ? "pending" : "not_evaluated",
    started: Date.now(),
    busy: false,
  };
}
export type CredentialSource = ((provider: string) => string) & { saved?: (provider: string) => boolean };

function cancelAttempt(attempt: Attempt): Attempt {
  const {failure: _failure, incompleteReason: _incompleteReason, ...receipt} = attempt;
  return {...receipt, status:"failed", text:"", error:"Request cancelled."};
}

export class Engine {
  active = false;
  constructor(
    private notify: () => void,
    private registry: ProviderRegistry,
    private checkpoint?: (run: Run) => Promise<void>,
  ) {}
  private async changed(run: Run) {
    this.notify();
    try { await this.checkpoint?.(structuredClone(run)); } finally { this.notify(); }
  }
  private async attempt(
    key: CredentialSource,
    settings: Settings,
    instructions: string,
    input: string,
    schema?: object,
    policy?: "current-v1" | "historical-openai-v0",
    recordedEndpoints?: Readonly<Record<string, string>>,
    signal?: AbortSignal,
    stream?:ProviderStreaming & {observer?:ExecutionObserver},
  ): Promise<Attempt> {
    try {
      const provider = settings.provider;
      if (!provider)
        return {
          id: crypto.randomUUID(),
          status: "failed",
          text: "",
          ms: 0,
          error: "Provider missing in run configuration.",
        };
      const providerAdapter = this.registry.get(provider);
      const selectedAdapter = providerAdapter?.execute;
      if (!selectedAdapter)
        return {
          id: crypto.randomUUID(),
          status: "failed",
          text: "",
          ms: 0,
          error: "Unsupported provider. Check expert settings.",
        };
      const currentEndpoint = this.registry.endpointFor(provider);
      const expectedEndpoint = recordedEndpoints?.[provider] ?? this.registry.originalEndpointFor(provider);
      if (currentEndpoint && expectedEndpoint && currentEndpoint !== expectedEndpoint)
        return { id: crypto.randomUUID(), status: "failed", text: "", ms: 0, error: "The provider endpoint changed since this run. Restore its recorded endpoint before retrying." };
      if (!policy)
        return {
          id: crypto.randomUUID(),
          status: "failed",
          text: "",
          ms: 0,
          error:
            "Run validation policy is missing. Import historical runs before retrying.",
        };
      const validate =
        policy === "historical-openai-v0"
          ? (providerAdapter!.validateHistorical ?? providerAdapter!.validate)
          : (config: Settings) => validateModelConfiguration(providerAdapter!, config);
      if (!validate)
        return {
          id: crypto.randomUUID(),
          status: "failed",
          text: "",
          ms: 0,
          error: "Historical provider validation is unavailable.",
        };
      const invalid = validate(settings) ??
        (policy === "historical-openai-v0" && providerAdapter!.capabilities(settings.model)
          ? modelParameterProblem(modelParameterDefinitions(providerAdapter!, settings.model), settings)
          : undefined);
      const structured =
        schema &&
        providerAdapter!.capabilities(settings.model)?.structuredOutput !==
          true;
      if (invalid || structured)
        return {
          id: crypto.randomUUID(),
          status: "failed",
          text: "",
          ms: 0,
          error: invalid
            ? sanitizedConfigText(invalid, settings)
            : "Structured output support is unknown or unsupported.",
        };
      const currentKey = requiresProviderKey(provider) ? key(provider) : '';
      if (requiresProviderKey(provider) && !currentKey.trim() && !key.saved?.(provider))
        return {
          id: crypto.randomUUID(),
          status: "failed",
          text: "",
          ms: 0,
          error: "API key missing. Open connection settings before retrying.",
        };
      const outcome = !requiresProviderKey(provider) || currentKey.trim()
        ? await selectedAdapter(currentKey, { settings, instructions, input, schema, signal, ...(stream && {stream}) })
        : await executeWithSavedProvider(provider, settings, instructions, input, schema, signal, stream?.observer);
      const attempt: Attempt = { id: crypto.randomUUID(), ...outcome };
      const cost = requestCost(attempt, provider, attempt.actualModel ? providerAdapter?.limits?.(attempt.actualModel)?.price : undefined);
      if (cost) attempt.cost = cost;
      return attempt;
    } catch {
      return {
        id: crypto.randomUUID(),
        status: "failed",
        text: "",
        error: "Operation failed. Check configuration before retrying.",
        ms: 0,
      };
    }
  }
  private async participant(run: Run, index: number, key: CredentialSource, signal?: AbortSignal, report?:ReturnType<typeof executionReporter>) {
    const r = run.results[index];
    const pending: Attempt = {
      id: crypto.randomUUID(),
      status: "running",
      startedAt: Date.now(),
      text: "",
      ms: 0,
    };
    r.attempts.push(pending);
    await this.changed(run);
    const ids = {operationId:pending.id,attemptId:pending.id};
    if (report) {
      report({type:"attempt-reset"},ids);
      report({type:"stage",stage:"generation"},ids);
    }
    const stream = report && {text:true,
      onEvent: (event:Parameters<NonNullable<ProviderStreaming["onEvent"]>>[0]) => {
        if (event.type === "text-delta") report(event,ids);
      },
      observer:{signal,onEvent:(event:Parameters<ExecutionListener>[0])=>{
        if (event.type === "text-delta" || event.type === "usage") report(event.type === "text-delta"
          ? {type:"text-delta",text:event.text} : {type:"usage", input:event.input, output:event.output, costUsd:event.costUsd},ids);
      }},
    };
    const a = await this.attempt(
      key,
      r.expert,
      r.expert.rolePrompt,
      run.snapshot.question,
      undefined,
      run.snapshot.validationPolicy,
      run.snapshot.providerEndpoints,
      signal,
      stream,
    );
    // Decide once at the checkpoint boundary. A later Stop cannot invalidate
    // a result already accepted here or disagree with its terminal event.
    const cancelled = signal?.aborted;
    const result = cancelled ? cancelAttempt(a) : a;
    Object.assign(pending, { ...result, id: pending.id });
    await this.changed(run);
    if (result.usage || result.cost) report?.({type:"usage",input:result.usage?.input,output:result.usage?.output,costUsd:result.cost?.usd},ids);
    report?.(cancelled ? {type:"cancelled"} : result.status === "succeeded" ? {type:"completed",result:null} : {type:"failed",status:502,message:"Generation did not complete."},ids);
  }
  private async evaluate(run: Run, key: CredentialSource, signal?: AbortSignal) {
    if (signal?.aborted) return;
    if (!evaluationRequested(run)) {
      run.evaluationStatus = "not_evaluated";
      await this.changed(run);
      return;
    }
    const answers = run.results
      .filter((r) => last(r.attempts)?.status === "succeeded")
      .map((r) => ({ resultId: r.id, answer: last(r.attempts)!.text }));
    if (!answers.length) {
      run.evaluationStatus = "skipped";
      await this.changed(run);
      return;
    }
    run.evaluationStatus = "running";
    const pending: Attempt = {
      id: crypto.randomUUID(),
      status: "running",
      startedAt: Date.now(),
      text: "",
      ms: 0,
    };
    run.evaluations.push(pending);
    await this.changed(run);
    const outcome = await this.attempt(
      key,
      run.snapshot.evaluator,
      evaluatorInstructions + (run.snapshot.evaluationCriteria ? "\nAdditional evaluation criteria:\n" + run.snapshot.evaluationCriteria : ""),
      JSON.stringify({
        question: run.snapshot.question,
        referenceAnswer: run.snapshot.reference,
        answers,
      }),
      evaluationSchema,
      run.snapshot.validationPolicy,
      run.snapshot.providerEndpoints,
      signal,
    );
    const a = signal?.aborted ? cancelAttempt(outcome) : outcome;
    Object.assign(pending, { ...a, id: pending.id });
    if (a.status === "succeeded") {
      try {
        run.evaluations.at(-1)!.judgments = validateEvaluation(
          a.text,
          answers.map((v) => v.resultId),
        );
        run.evaluationStatus = "completed";
      } catch {
        pending.status = "failed";
        pending.error =
          "Invalid structured evaluation: missing, duplicate, unknown, or malformed result IDs.";
        run.evaluationStatus = "failed";
      }
    } else run.evaluationStatus = "failed";
    await this.changed(run);
  }
  async execute(
    run: Run,
    key: CredentialSource,
    retryIndex?: number,
    evaluationOnly = false,
    signal?: AbortSignal,
    onEvent?: ExecutionListener,
  ) {
    if (this.active || run.busy || signal?.aborted) return;
    if (
      retryIndex !== undefined &&
      (!run.results[retryIndex] ||
        last(run.results[retryIndex].attempts)?.status === "succeeded")
    )
      return;
    const report = onEvent && executionReporter(onEvent,run.id);
    report?.({type:"started"});
    this.active = true;
    run.busy = true;
    delete run.interrupted;
    run.ended = undefined;
    try {
      await this.changed(run);
      if (evaluationOnly) await this.evaluate(run, key, signal);
      else if (retryIndex !== undefined) {
        const previousStatus = run.evaluationStatus;
        if (evaluationRequested(run)) run.evaluationStatus = "stale";
        await this.changed(run);
        await this.participant(run, retryIndex, key, signal, report);
        if (last(run.results[retryIndex].attempts)?.status === "succeeded")
          await this.evaluate(run, key, signal);
        else {
          run.evaluationStatus = previousStatus;
          await this.changed(run);
        }
      } else {
        let next = 0, stopped = false;
        const settled = await Promise.allSettled(
          Array.from({ length: Math.min(3, run.results.length) }, async () => {
            while (!stopped && !signal?.aborted && next < run.results.length) {
              const index = next++;
              try { await this.participant(run, index, key, signal, report); } catch(error) { stopped = true; throw error; }
            }
          }),
        );
        const failed = settled.find((result): result is PromiseRejectedResult => result.status === 'rejected');
        if (failed) throw failed.reason;
        await this.evaluate(run, key, signal);
      }
    } finally {
      run.busy = false;
      run.ended = Date.now();
      this.active = false;
      await this.changed(run);
    }
  }
}
