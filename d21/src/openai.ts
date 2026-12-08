import { outputLimitExplanation } from "./completion-diagnostic.ts";
import { executionCapture } from "./execution-evidence.ts";
import { DEFAULT_ENDPOINTS } from "./provider-endpoints.ts";
import { billingUsage } from './token-billing.ts';
import { requestClock, withServerTime } from "./server-time-context.ts";
import { capabilities } from "./openai-model-catalog.ts";
import {
  captureExecutionParameters,
  type ExecutionParameters,
} from "./execution-parameters.ts";
import { parameterPayload, validateParameters } from "./api-parameters.ts";
import { incompleteExplanation } from "./result-explanations.ts";
import type { Usage, IncompleteReason } from "./models";
import { validSettings } from "./openai-model-compat.ts";
import { sanitizeFailureText } from "./normalized-failure.ts";
import type { Adapter, Request } from "./provider-contract";
import type { Attempt } from "./models";
const requestTimeoutMs = 120000;

export type { Adapter, Request } from "./provider-contract";
const statusError = (status: number) =>
  status === 401
    ? "Authentication failed (401). Check your key privately in connection settings."
    : status === 429
      ? "Rate limit or quota exceeded (429). Check your account quota and request limits before retrying."
      : status === 403
        ? "Access denied (403). Check project and model permissions."
        : status === 400
          ? "Request rejected (400). Check model capabilities, input length, and settings."
          : status === 404
            ? "Model unavailable (404). Check the model ID and project access."
            : `OpenAI request failed (${status}). Check service status before retrying.`;
async function respondInternal(
  key: string,
  request: Request,
  onDispatch: (body: Record<string, unknown>) => void,
  endpoint: string,
  capture: ReturnType<typeof executionCapture>,
): Promise<Omit<Attempt, "id">> {
  const start = performance.now();
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, requestTimeoutMs);
  let usage: Usage | undefined;
  let actualModel: string | undefined;
  let text = "";
  try {
    if (!key.trim() || !validSettings({ ...request.settings, parameters: undefined }))
      return {
        status: "failed",
        text: "",
        error:
          "Invalid model settings. Check the selected model’s reasoning options and output token limit.",
        ms: performance.now() - start,
      };
    if (
      request.schema &&
      !capabilities(request.settings.model)?.structuredOutput
    )
      return {
        status: "failed",
        text: "",
        error:
          "Structured generation requires a catalog model. Custom model capabilities are unverified.",
        ms: performance.now() - start,
      };
    const parameterError = validateParameters(request.settings.parameters ?? []);
    if (parameterError) return { status: "failed", text: "", error: parameterError, ms: performance.now() - start };
    const parameters = request.settings.parameters ? parameterPayload(request.settings.parameters) : { max_output_tokens: request.settings.maxTokens };
    const reserved = ["model", "store", "instructions", "input", "text", "reasoning"];
    if (reserved.some((name) => Object.hasOwn(parameters, name)))
      return { status: "failed", text: "", error: "A parameter conflicts with fields managed by OpenAI.", ms: performance.now() - start };
    const effort = parameters.reasoning_effort;
    if (effort !== undefined && request.settings.reasoning)
      return { status: "failed", text: "", error: "A parameter conflicts with the configured OpenAI reasoning setting.", ms: performance.now() - start };
    const { reasoning_effort: _effort, ...otherParameters } = parameters;
    const body: Record<string, unknown> = {
      model: request.settings.model,
      store: false,
      instructions: request.instructions,
      input: request.input,
      ...otherParameters,
      ...(effort !== undefined ? { reasoning: { effort } } : {}),
      ...(capabilities(request.settings.model)?.reasoningEfforts.includes(
        request.settings.reasoning || "",
      ) && request.settings.reasoning
        ? { reasoning: { effort: request.settings.reasoning } }
        : {}),
      ...(request.schema
        ? {
            text: {
              format: {
                type: "json_schema",
                name: "lab_output",
                strict: true,
                schema: request.schema,
              },
            },
          }
        : {}),
    };
    onDispatch(body);
    const dispatched = withServerTime(body, await requestClock(controller.signal));
    const requestBody = JSON.stringify(dispatched);
      capture.request({provider:"openai",model:request.settings.model,method:"POST",endpoint,body:JSON.parse(requestBody)});
    const res = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      credentials: "omit",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: requestBody,
    });
    capture.response({status:res.status,representation:"body-not-captured"});
    if (!res.ok) {
      let detail = "";
      {
        try {
          const payload = await res.json();
          capture.response({status:res.status,representation:"json",body:payload});
          const message = typeof payload?.error === "string" ? payload.error : payload?.error?.message ?? payload?.message;
          if (typeof message === "string") detail = sanitizeFailureText(message, key);
        } catch {
          /* Use the sanitized status message. */
        }
      }
      return {
        status: "failed",
        text: "",
        error: detail ? `OpenAI request failed (${res.status}): ${detail}` : statusError(res.status),
        ms: performance.now() - start,
      };
    }
    const data = await res.json();
    capture.response({status:res.status,representation:"json",body:data});
    actualModel = typeof data.model === "string" ? data.model : undefined;
    usage = billingUsage("openai", data.usage, data.service_tier);
    if (usage && endpoint !== DEFAULT_ENDPOINTS.openai) usage.billingIncomplete = true;
    const content = (Array.isArray(data.output) ? data.output : []).flatMap(
      (v: { content?: unknown[] }) =>
        Array.isArray(v.content) ? v.content : [],
    ) as { type: string; text?: string }[];
    text = content
      .filter((c) => c.type === "output_text" && typeof c.text === "string")
      .map((c) => c.text)
      .join("\n");
    if (content.some((c) => c.type === "refusal"))
      return {
        status: "failed",
        text: "",
        error:
          "The model refused this request. Review the input before retrying.",
        usage, actualModel,
        ms: performance.now() - start,
      };
    if (data.status === "incomplete") {
      const rawReason: unknown = data.incomplete_details?.reason;
      const incompleteReason =
        typeof rawReason === "string" &&
        [
          "max_output_tokens",
          "content_filter",
          "max_messages",
          "steered",
        ].includes(rawReason)
          ? (rawReason as IncompleteReason)
          : undefined;
      return {
        status: "incomplete",
        text,
        usage, actualModel,
        incompleteReason,
        error: incompleteReason === "max_output_tokens" ? outputLimitExplanation(text) : incompleteExplanation(incompleteReason),
        ms: performance.now() - start,
      };
    }
    if (data.status !== "completed" || !text.trim())
      return {
        status: "failed",
        text,
        usage, actualModel,
        error: "No complete text answer was returned.",
        ms: performance.now() - start,
      };
    return {
      status: "succeeded",
      text,
      usage,
      actualModel: actualModel ?? request.settings.model,
      ms: performance.now() - start,
    };
  } catch {
    return {
      status: timedOut ? "timed-out" : "failed",
      ...(timedOut ? {failure:{category:"timeout" as const,summary:"The request timed out.",timeoutMs:requestTimeoutMs}} : {}),
      text,
      usage,
      error: timedOut
        ? "Request timed out after 120 seconds. A remote request may still be billable."
        : "Request could not complete. Check network, browser restrictions, and configuration. No automatic retry was made.",
      ms: performance.now() - start,
    };
  } finally {
    clearTimeout(timer);
  }
}

export const respondAtEndpoint = async (key: string, request: Request, endpoint: string) => {
  let executionParameters: ExecutionParameters | undefined;
  const capture = executionCapture(key);
  const result = await respondInternal(key, request, (body) => {
    executionParameters = captureExecutionParameters(body, key);
  }, endpoint, capture);
  return executionParameters === undefined
    ? { ...result, evidence: capture.evidence }
    : { ...result, executionParameters, evidence: capture.evidence };
};
export const respond: Adapter = (key, request) => respondAtEndpoint(key, request, "https://api.openai.com/v1/responses");
