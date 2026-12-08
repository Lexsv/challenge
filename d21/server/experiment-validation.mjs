import { capturedEvidence } from "../src/execution-evidence.ts";
import { captureExecutionParameters } from "../src/execution-parameters.ts";
import { sanitizeFailureText } from "../src/normalized-failure.ts";
import { providerTimingFields } from "../src/ollama-protocol.ts";
export class ExperimentError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const invalid = () => {
  throw new ExperimentError(400, "Invalid experiment document.");
};
const object = (v, keys) => {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    Object.keys(v).some((k) => !keys.includes(k))
  )
    invalid();
  return v;
};
const text = (v, max = 100000) => {
  if (typeof v !== "string" || v.length > max) invalid();
};
const number = (v) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) invalid();
};
const list = (v, fn, max = 1000) => {
  if (!Array.isArray(v) || v.length > max) invalid();
  v.forEach(fn);
};
export const experimentId = (v) =>
  typeof v === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(v);
const id = (v) => {
  if (!experimentId(v)) invalid();
};
const unique = (values) => {
  if (new Set(values).size !== values.length) invalid();
};
const secretKey =
  /(authorization|password|secret|credential|api[_-]?key|private[_-]?key|access[_-]?token|refresh[_-]?token|headers|cookie)|^token$/i;
function settings(v, expert = false) {
  object(v, [
    "provider",
    "model",
    "maxTokens",
    "reasoning",
    "parameters",
    ...(expert ? ["id", "name", "roleLabel", "description", "rolePrompt"] : []),
  ]);
  text(v.model, 200);
  if (v.provider !== undefined) text(v.provider, 100);
  number(v.maxTokens);
  if (!Number.isSafeInteger(v.maxTokens)) invalid();
  if (v.reasoning !== undefined) text(v.reasoning, 100);
  if (v.parameters !== undefined)
    list(
      v.parameters,
      (p) => {
        object(p, ["id", "key", "value", "enabled"]);
        id(p.id);
        text(p.key, 100);
        text(p.value, 10000);
        if (secretKey.test(p.key) || typeof p.enabled !== "boolean") invalid();
      },
      100,
    );
  if (expert) {
    id(v.id);
    text(v.name, 200);
    text(v.description);
    text(v.rolePrompt);
    if (v.roleLabel !== undefined) text(v.roleLabel, 200);
  }
}
export function validateWorkspace(v) {
  object(v, [
    "experts",
    "tasks",
    "inactiveIds",
    "excludedExpertIds",
    "excludedTaskIds",
    "runMode",
    "evaluationCriteria",
    "generationSettings",
    "evaluatorSettings",
    "openAIModel",
  ]);
  list(v.experts, (e) => settings(e, true), 128);
  unique(v.experts.map((e) => e.id));
  list(v.tasks, (t) => {
    object(t, ["id", "version", "question", "reference"]);
    id(t.id);
    text(t.question);
    text(t.reference);
    if (!Number.isSafeInteger(t.version) || t.version < 1) invalid();
  });
  unique(v.tasks.map((t) => t.id));
  for (const k of ["inactiveIds", "excludedExpertIds", "excludedTaskIds"])
    list(v[k], id);
  if (!["selected", "all"].includes(v.runMode)) invalid();
  text(v.evaluationCriteria);
  text(v.openAIModel, 200);
  for (const k of ["generationSettings", "evaluatorSettings"])
    if (v[k] !== undefined) settings(v[k]);
  return v;
}
const verdict = (v) => {
  if (!["correct", "incorrect", "unable_to_assess"].includes(v)) invalid();
};
function attempt(v, evaluation = false) {
  object(v, [
    "id",
    "executionParameters",
    "evidence",
    "startedAt",
    "actualModel",
    "timing",
    "status",
    "text",
    "error",
    "failure",
    "incompleteReason",
    "usage",
    "cost",
    "ms",
    "manual",
    ...(evaluation ? ["judgments"] : []),
  ]);
  id(v.id);
  if (v.startedAt !== undefined) number(v.startedAt);
  if (v.evidence !== undefined) {
    object(v.evidence, ["request", "response"]);
    for (const key of Object.keys(v.evidence)) v.evidence[key] = capturedEvidence(v.evidence[key]);
  }
  text(v.text, 1000000);
  number(v.ms);
  if (
    !["running", "succeeded", "failed", "timed-out", "incomplete"].includes(
      v.status,
    )
  )
    invalid();
  if (v.actualModel !== undefined) text(v.actualModel, 200);
  if (v.error !== undefined) {
    text(v.error);
    v.error = sanitizeFailureText(v.error, "");
  }
  if (
    v.incompleteReason !== undefined &&
    ![
      "max_output_tokens",
      "content_filter",
      "max_messages",
      "steered",
    ].includes(v.incompleteReason)
  )
    invalid();
  if (v.manual !== undefined) verdict(v.manual);
  if (v.usage !== undefined) {
    object(v.usage, [
      "input",
      "output",
      "reasoning",
      "cachedInput",
      "cacheWriteInput",
      "longCacheWriteInput",
      "billingIncomplete",
    ]);
    for (const [k, n] of Object.entries(v.usage)) {
      if (k === "billingIncomplete") {
        if (typeof n !== "boolean") invalid();
      } else number(n);
    }
  }
  if (v.timing !== undefined) {
    object(v.timing, providerTimingFields);
    Object.values(v.timing).forEach(number);
  }
  if (v.cost !== undefined) {
    object(v.cost, ["usd", "source", "estimated", "catalogDate"]);
    number(v.cost.usd);
    if (
      !["provider", "catalog"].includes(v.cost.source) ||
      typeof v.cost.estimated !== "boolean"
    )
      invalid();
    if (v.cost.catalogDate !== undefined) text(v.cost.catalogDate, 100);
  }
  if (v.failure !== undefined) {
    object(v.failure, [
      "category",
      "summary",
      "httpStatus",
      "providerMessage",
      "retryAfter",
      "timeoutMs",
    ]);
    for (const [k, x] of Object.entries(v.failure)) {
      if (k === "httpStatus" || k === "timeoutMs") {
        number(x);
        if (k === "timeoutMs" && x <= 0) invalid();
      } else {
        text(x, 1000);
        v.failure[k] = sanitizeFailureText(x, "");
      }
    }
  }
  if (v.executionParameters !== undefined) {
    if (
      !v.executionParameters ||
      typeof v.executionParameters !== "object" ||
      Array.isArray(v.executionParameters)
    )
      invalid();
    v.executionParameters = captureExecutionParameters(
      v.executionParameters,
      "",
    );
  }
  if (evaluation && v.judgments !== undefined)
    list(
      v.judgments,
      (j) => {
        object(j, ["resultId", "verdict", "explanation"]);
        id(j.resultId);
        verdict(j.verdict);
        text(j.explanation);
      },
      128,
    );
}
export function validateRun(v) {
  object(v, [
    "id",
    "snapshot",
    "results",
    "evaluations",
    "evaluationStatus",
    "started",
    "ended",
    "busy",
    "interrupted",
  ]);
  id(v.id);
  number(v.started);
  if (v.ended !== undefined) number(v.ended);
  if (
    typeof v.busy !== "boolean" ||
    (v.interrupted !== undefined && typeof v.interrupted !== "boolean")
  )
    invalid();
  if (
    ![
      "pending",
      "running",
      "completed",
      "failed",
      "skipped",
      "stale",
      "not_evaluated",
    ].includes(v.evaluationStatus)
  )
    invalid();
  const s = object(v.snapshot, [
    "validationPolicy",
    "providerEndpoints",
    "question",
    "reference",
    "batchTask",
    "evaluationRequested",
    "experts",
    "evaluator",
    "evaluationCriteria",
  ]);
  if (!["current-v1", "historical-openai-v0"].includes(s.validationPolicy))
    invalid();
  text(s.question);
  text(s.reference);
  if (s.evaluationCriteria !== undefined) text(s.evaluationCriteria);
  if (typeof s.evaluationRequested !== "boolean") invalid();
  settings(s.evaluator);
  list(s.experts, (e) => settings(e, true), 128);
  unique(s.experts.map((e) => e.id));
  if (s.batchTask !== undefined) {
    object(s.batchTask, ["id", "version"]);
    id(s.batchTask.id);
    if (!Number.isSafeInteger(s.batchTask.version) || s.batchTask.version < 1)
      invalid();
  }
  if (s.providerEndpoints !== undefined) {
    if (
      !s.providerEndpoints ||
      typeof s.providerEndpoints !== "object" ||
      Array.isArray(s.providerEndpoints)
    )
      invalid();
    for (const [k, url] of Object.entries(s.providerEndpoints)) {
      text(k, 100);
      text(url, 2048);
      try {
        const parsed = new URL(url, "http://localhost");
        if (
          !["http:", "https:"].includes(parsed.protocol) ||
          parsed.username ||
          parsed.password ||
          parsed.search ||
          parsed.hash
        )
          invalid();
      } catch {
        invalid();
      }
    }
  }
  list(
    v.results,
    (r) => {
      object(r, ["id", "expert", "attempts"]);
      id(r.id);
      settings(r.expert, true);
      list(r.attempts, (a) => attempt(a), 100);
      unique(r.attempts.map((a) => a.id));
    },
    128,
  );
  unique(v.results.map((r) => r.id));
  list(v.evaluations, (a) => attempt(a, true), 100);
  unique(v.evaluations.map((a) => a.id));
  if (v.results.length !== s.experts.length) invalid();
  return v;
}
