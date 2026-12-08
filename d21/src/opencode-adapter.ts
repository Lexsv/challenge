import { executionCapture } from "./execution-evidence.ts";
import { billingUsage, providerCost } from './token-billing.ts';
import { requestClock, withServerTime } from "./server-time-context.ts";
import { httpFailure, sanitizeFailureText, type NormalizedFailure } from "./normalized-failure.ts";
import { parameterPayload } from "./api-parameters.ts";
import { captureExecutionParameters } from "./execution-parameters.ts";
import { consoleTransportUrl } from "./opencode-console-transport.ts";
import { consoleVerificationPlan } from "./opencode-console-verification.ts";
import type { Adapter, Request } from "./provider-contract";

const requestTimeoutMs = 120000;

export type OpenCodeMode = "console";
export const INFERENCE_ENDPOINTS = {
  console: "https://opencode.ai/inference/openai/v1/chat/completions",
} as const;

// Separate boundary: never forward credentials to arbitrary or redirected URLs.
export function openCodeAdapter(
  mode: OpenCodeMode,
  fetcher: typeof fetch = fetch,
  endpoint: () => string = () => INFERENCE_ENDPOINTS[mode],
): Adapter {
  const execute = async (key: string, request: Request, capture: ReturnType<typeof executionCapture>): ReturnType<Adapter> => {
    if (mode !== "console") throw new Error("Unsupported provider mode.");
    const started = performance.now();
    if (!key.trim() || !request.settings.model.trim())
      return {
        status: "failed",
        text: "",
        error: "OpenCode key or model is missing.",
        ms: performance.now() - started,
      };
    const abort = new AbortController();
    let timeout = false;
    const timer = setTimeout(() => {
      timeout = true;
      abort.abort();
    }, requestTimeoutMs);
    try {
      const plan = mode === "console" ? consoleVerificationPlan(request.settings.model, endpoint()) : undefined;
      if (mode === "console" && !plan) return { status: "failed", text: "", error: "OpenCode Console protocol is unavailable for this model or endpoint.", failure: { category: "unsupported_protocol", summary: "The model protocol is unavailable for this endpoint." } satisfies NormalizedFailure, ms: performance.now() - started };
      const params = request.settings.parameters
        ? parameterPayload(request.settings.parameters)
        : {};
      const reserved = [
        "model",
        "messages",
        "response_format",
        "max_completion_tokens",
        ...(plan?.protocol === "responses" ? ["input", "instructions", "text"] : []),
      ];
      if (reserved.some((name) => Object.hasOwn(params, name)))
        return {
          status: "failed",
          text: "",
          error: "A parameter conflicts with fields managed by OpenCode.",
          ms: performance.now() - started,
        };
      const { max_output_tokens, ...rest } = params;
      const effort = plan?.protocol === "responses" ? rest.reasoning_effort : undefined;
      if (effort !== undefined && Object.hasOwn(rest, "reasoning")) return { status: "failed", text: "", error: "A parameter conflicts with fields managed by OpenCode.", ms: performance.now() - started };
      const responseParams = { ...rest };
      if (effort !== undefined) delete responseParams.reasoning_effort;
      const body = plan?.protocol === "responses" ? {
        ...responseParams,
        ...(effort !== undefined ? { reasoning: { effort } } : {}),
        max_output_tokens: Object.hasOwn(params, "max_output_tokens") ? max_output_tokens : request.settings.maxTokens,
        model: request.settings.model,
        instructions: request.instructions,
        input: request.input,
        ...(request.schema ? { text: { format: { type: "json_schema", name: "lab_output", strict: true, schema: request.schema } } } : {}),
      } : {
        ...rest,
        max_completion_tokens: Object.hasOwn(params, "max_output_tokens") ? max_output_tokens : request.settings.maxTokens,
        model: request.settings.model,
        messages: [
          { role: "system", content: request.instructions },
          { role: "user", content: request.input },
        ],
        ...(request.schema ? { response_format: { type: "json_schema", json_schema: { name: "lab_output", strict: true, schema: request.schema } } } : {}),
      };
      const configuration = { ...body };
      delete (configuration as Record<string, unknown>).messages;
      delete (configuration as Record<string, unknown>).input;
      delete (configuration as Record<string, unknown>).instructions;
      const executionParameters = captureExecutionParameters(
        configuration,
        key,
      );
      const dispatched = withServerTime(body, await requestClock(abort.signal));
      const requestBody = JSON.stringify(dispatched);
      capture.request({provider:"opencode-console",model:request.settings.model,method:"POST",endpoint:plan?.endpoint ?? endpoint(),body:JSON.parse(requestBody)});
      const response = await fetcher(plan ? consoleTransportUrl(plan.endpoint) : endpoint(), {
        method: "POST",
        redirect: "error",
        credentials: "omit",
        signal: abort.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: requestBody,
      });
      capture.response({status:response.status,representation:"body-not-captured"});
      if (!response.ok) {
        let detail = "";
        let failureCost: ReturnType<typeof providerCost>;
        try {
          const payload: unknown = await response.json();
          capture.response({status:response.status,representation:"json",body:payload});
          if (payload && typeof payload === "object") {
            const billing = (payload as { usage?: { cost?: unknown; opencode?: { estimated?: unknown } } }).usage;
            if (endpoint() === INFERENCE_ENDPOINTS[mode]) failureCost = providerCost("opencode-" + mode, billing);
            const record = payload as { error?: unknown; message?: unknown; error_description?: unknown };
            const error = record.error ?? record.message ?? record.error_description;
            const message =
              typeof error === "string"
                ? error
                : error && typeof error === "object" && "message" in error
                  ? (error as { message?: unknown }).message
                  : undefined;
            if (typeof message === "string") detail = sanitizeFailureText(message, key);
          }
        } catch {
          /* Use the status-only fallback. */
        }
        const failure = httpFailure(response.status, detail, response.headers?.get("retry-after"));
        return {
          status: "failed",
          text: "",
          failure,
          ...(failureCost && { cost: failureCost }),
          error: detail
            ? `OpenCode request failed (${response.status}): ${detail}`
            : `OpenCode request failed (${response.status}). Check account access, model and settings.`,
          ms: performance.now() - started,
          executionParameters,
        };
      }
      let data: any;
      try { data = await response.json(); capture.response({status:response.status,representation:"json",body:data}); }
      catch { return { status: "failed", text: "", error: "The provider returned an invalid response.", failure: { category: "malformed_response", summary: "The provider returned an invalid response.", httpStatus: response.status }, ms: performance.now() - started, executionParameters }; }
      if (!data || typeof data !== "object" || Array.isArray(data)) return { status: "failed", text: "", error: "The provider returned an invalid response.", failure: { category: "malformed_response", summary: "The provider returned an invalid response.", httpStatus: response.status }, ms: performance.now() - started, executionParameters };
      const choice = data.choices?.[0];
      const text = plan?.protocol === "responses"
        ? (Array.isArray(data.output) ? data.output.flatMap((item: { content?: unknown }) => Array.isArray(item.content) ? item.content : []).filter((part: { type?: string; text?: unknown }) => part?.type === "output_text" && typeof part.text === "string").map((part: { text: string }) => part.text).join("") : "")
        : typeof choice?.message?.content === "string" ? choice.message.content : "";
      const provider = "opencode-" + mode;
      const usage = billingUsage(provider, data.usage, data.service_tier);
      const official = endpoint() === INFERENCE_ENDPOINTS[mode];
      if (usage && !official) usage.billingIncomplete = true;
      const cost = official ? providerCost(provider, data.usage) : undefined;
      const common = {
        text,
        ...(cost && {cost}),
        usage,
        ms: performance.now() - started,
        actualModel:
          typeof data.model === "string" ? data.model : undefined,
        executionParameters,
      };
      if (choice?.finish_reason === "length" || (plan?.protocol === "responses" && data.status === "incomplete" && data.incomplete_details?.reason === "max_output_tokens"))
        return {
          ...common,
          status: "incomplete",
          incompleteReason: "max_output_tokens",
          error: "The response reached its output limit.",
        };
      if (choice?.finish_reason === "content_filter" || (plan?.protocol === "responses" && data.status === "incomplete" && data.incomplete_details?.reason === "content_filter"))
        return {
          ...common,
          status: "incomplete",
          incompleteReason: "content_filter",
          error: "The response was restricted by a content filter.",
        };
      if (!text.trim() || (plan?.protocol === "responses" ? data.status !== "completed" : choice?.finish_reason !== "stop"))
        return {
          ...common,
          status: "failed",
          error: "No complete text answer was returned.",
          failure: { category: "malformed_response", summary: "No complete text answer was returned.", httpStatus: response.status },
        };
      return { ...common, status: "succeeded" };
    } catch {
      return {
        status: timeout ? "timed-out" : "failed",
        text: "",
        error: timeout
          ? "OpenCode request timed out; the remote request may still be billable."
          : "OpenCode request could not complete. Check the network and settings.",
        failure: timeout
          ? { category: "timeout", summary: "The request timed out.", timeoutMs: requestTimeoutMs }
          : { category: "transport", summary: "The request could not complete. A network, browser CORS, or local proxy issue may be responsible." },
        ms: performance.now() - started,
      };
    } finally {
      clearTimeout(timer);
    }
  };
  return async (key, request) => {
    const capture = executionCapture(key);
    const result = await execute(key, request, capture);
    return {...result, evidence:capture.evidence};
  };
}
