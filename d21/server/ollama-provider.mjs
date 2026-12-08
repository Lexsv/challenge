import { executionCapture } from "../src/execution-evidence.ts";
import {
  ollamaUsage,
  OllamaValidationError,
  ollamaModel,
  ollamaOptions,
  validOllamaModel,
  ollamaRoute,
} from "../src/ollama-protocol.ts";
import { localUiRequest, readConfig } from "./mcp-routes.mjs";
import { executionSnapshot } from "./knowledge-execution-snapshot.mjs";

export function ollamaBaseUrl(
  value = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
) {
  const url = new URL(value);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    /(^|\.)ollama\.com$/i.test(url.hostname)
  )
    throw new OllamaValidationError(
      "OLLAMA_BASE_URL must be a local Ollama origin without credentials, path, query or fragment.",
    );
  return url.origin;
}
export function createOllamaProvider({
  baseUrl,
  fetcher = fetch,
  timeoutMs = 120000,
} = {}) {
  let base;
  try {
    base = ollamaBaseUrl(baseUrl);
  } catch {
    /* Invalid native configuration must not disable other providers. */
  }
  async function call(path, body, signal, diagnostics) {
    if (!base)
      throw new OllamaValidationError(
        "Invalid OLLAMA_BASE_URL. Configure a trusted local Ollama origin on the backend.",
      );
    const response = await fetcher(base + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "error",
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
        : AbortSignal.timeout(timeoutMs),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    diagnostics?.response(executionSnapshot({provider:"ollama",model:body?.model,status:response.status,representation:"body-not-captured"}));
    let data;
    try {
      data = await response.json();
    } catch {
      throw new OllamaValidationError("Ollama returned an invalid response.");
    }
    diagnostics?.response(executionSnapshot({provider:"ollama", model:body?.model, status:response.status, representation:"json", body:data}));
    if (!response.ok || data?.error) {
      const error = new OllamaValidationError(
        response.status === 404
          ? "The selected Ollama model is unavailable. Refresh models; no alternative model was used."
          : `Ollama request failed (HTTP ${response.status}).`,
      );
      error.status = response.status === 404 ? 404 : 502;
      const usage = ollamaUsage(data);
      error.receipt = {
        prompt_eval_count: usage.input,
        eval_count: usage.output,
      };
      throw error;
    }
    return data;
  }
  async function describe(model, signal) {
    if (!validOllamaModel(model))
      throw new OllamaValidationError("Select an installed Ollama model.");
    return ollamaModel(model, await call("/api/show", { model }, signal));
  }
  async function discover() {
    const data = await call("/api/tags");
    if (!Array.isArray(data?.models))
      throw new OllamaValidationError(
        "Ollama returned an invalid model catalog.",
      );
    const models = [];
    for (const item of data.models) {
      if (!validOllamaModel(item.name)) continue;
      models.push(await describe(item.name));
    }
    return models;
  }
  async function request(
    value,
    isCurrent = () => true,
    signal,
    guard,
    diagnostics,
  ) {
    try {
      if (
        !value ||
        Object.keys(value).some(
          (k) =>
            ![
              "model",
              "messages",
              "stream",
              "options",
              "think",
              "tools",
              "format",
            ].includes(k),
        ) ||
        !Array.isArray(value.messages) ||
        value.stream !== false
      )
        throw new OllamaValidationError("Invalid native Ollama request.");
      const model = await describe(value.model, signal);
      if (!isCurrent() || signal?.aborted)
        return {
          status: 409,
          body: { error: "Ollama request cancelled or superseded." },
        };
      const options = value.options ?? {};
      const params = Object.entries({
        ...options,
        ...(value.think === undefined ? {} : { think: value.think }),
      })
        .filter(([key]) => key !== "num_predict")
        .map(([key, v]) => ({
          id: key,
          enabled: true,
          key,
          value: JSON.stringify(v),
        }));
      const selected = ollamaOptions(
        {
          model: value.model,
          maxTokens: options.num_predict ?? 1024,
          parameters: params,
        },
        model,
      );
      if (value.tools?.length && !model.tools)
        throw new OllamaValidationError(
          "The selected Ollama model does not support tools. Select a compatible model explicitly.",
        );
      if (
        value.messages.some(
          (m) =>
            !m ||
            !["system", "user", "assistant", "tool"].includes(m.role) ||
            typeof m.content !== "string",
        )
      )
        throw new OllamaValidationError(
          "Invalid Ollama conversation messages.",
        );
      const body = { ...value, ...selected, stream: false };
      const dispatch = () => {
        diagnostics?.request(
          executionSnapshot({ provider: "ollama", model: value.model, method:"POST", endpoint:base + "/api/chat", body }),
        );
        return call("/api/chat", body, signal, diagnostics);
      };
      const data = await (guard ? guard(dispatch) : dispatch());
      if (data?.model !== value.model)
        throw new OllamaValidationError(
          "Ollama returned a different model. The response was rejected.",
        );

      return { status: 200, body: data };
    } catch (error) {
      const timeout = error?.name === "TimeoutError",
        cancelled = signal?.aborted;
      const message = timeout
        ? "Ollama timed out. Check the server or retry explicitly."
        : cancelled
          ? "Ollama request cancelled."
          : error instanceof OllamaValidationError
            ? error.message
            : "Ollama is unavailable. Check OLLAMA_BASE_URL and the server.";
      return {
        status:
          error.status ??
          (timeout
            ? 504
            : cancelled
              ? 409
              : error instanceof OllamaValidationError
                ? 422
                : 503),
        body: {
          error: message,
          ...(error.receipt ?? {}),
          ...(timeout
            ? {
                failure: {
                  category: "timeout",
                  summary: "The request timed out.",
                  timeoutMs,
                },
              }
            : {}),
        },
      };
    }
  }
  async function route(req, path, reply) {
    if (!path.startsWith(ollamaRoute + "/")) return false;
    if (!localUiRequest(req, "ollama")) {
      reply(403, { error: "Local UI access required." });
      return true;
    }
    try {
      if (path === ollamaRoute + "/config" && req.method === "GET") {
        reply(
          base ? 200 : 503,
          base ? { baseUrl: base } : { error: "Invalid Ollama configuration." },
        );
        return true;
      }
      if (path === ollamaRoute + "/models" && req.method === "GET") {
        reply(200, { models: await discover(), baseUrl: base });
        return true;
      }
      if (path === ollamaRoute + "/request" && req.method === "POST") {
        const capture = req.headers["x-experiment-capture"] === "1" ? executionCapture() : undefined;
        const result = await request(await readConfig(req), undefined, undefined, undefined, capture);
        reply(result.status, capture ? {...result.body, executionEvidence: capture.evidence} : result.body);
        return true;
      }
      reply(404, { error: "Unsupported Ollama operation." });
    } catch (error) {
      reply([400, 413, 415].includes(error?.status) ? error.status : 503, {
        error: [400, 413, 415].includes(error?.status)
          ? "Invalid native Ollama request."
          : "Ollama model discovery is unavailable. Check OLLAMA_BASE_URL and the server.",
      });
    }
    return true;
  }
  return { discover, describe, request, route, baseUrl: base };
}
