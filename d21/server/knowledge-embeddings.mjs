import { getEncoding } from "js-tiktoken";
import {
  embeddingModels,
  isEmbeddingModel,
  estimatedEmbeddingCost,
} from "../src/embedding-config.ts";
import { DocumentProblem } from "./knowledge-extraction.mjs";
import { IndependentRetrievalFailure, recognizedNetworkFailure } from "./knowledge-retrieval-failure.mjs";
let encoder;
export function inputTokens(text) {
  encoder ??= getEncoding("cl100k_base");
  return encoder.encode(text, [], []).length;
}
export function vectorValid(v, d) {
  if (!Array.isArray(v) || v.length !== d) return false;
  let nonzero = false;
  for (let i = 0; i < d; i++) {
    if (!Object.hasOwn(v, i)) return false;
    const coordinate = v[i];
    if (!Number.isFinite(coordinate)) return false;
    if (coordinate !== 0) nonzero = true;
  }
  return nonzero;
}
export function selectModel(model) {
  if (!isEmbeddingModel(model))
    throw new DocumentProblem("Unsupported embedding model.", 400);
  return {
    provider: "openai",
    model,
    dimensions: embeddingModels[model].dimensions,
  };
}
/** EmbeddingProvider boundary. Only credential transport knows the saved-key implementation. */
/** @implements {import("./knowledge-vector-contracts.ts").EmbeddingProvider} */
export class OpenAIEmbeddingProvider {
  id = "openai";
  get revision() {
    return this.transport.openAIRevision?.() ?? 0;
  }
  constructor(transport) {
    this.transport = transport;
  }
  async discover(refresh = false) {
    const r = await this.transport.discoverOpenAI(refresh);
    if (r.status !== 200)
      throw new DocumentProblem(
        "Model discovery failed (HTTP " +
          r.status +
          "). Verify the saved OpenAI connection.",
        r.status,
      );
    return r.body.ids.filter(isEmbeddingModel);
  }
  async embedBatch(profile, inputs) {
    if (
      !inputs.length ||
      inputs.length > 64 ||
      inputs.some((t) => typeof t !== "string" || !t.trim())
    )
      throw new DocumentProblem("Invalid embedding inputs.");
    const start = performance.now();
    let result;
    try {
      result = await this.transport.embedOpenAI({
        model: profile.model,
        input: inputs,
        encoding_format: "float",
      });
    } catch (error) {
      // A decoder can identify an external protocol failure at its exact
      // boundary. Arbitrary SyntaxErrors/TypeErrors remain internal failures.
      if (error instanceof IndependentRetrievalFailure) throw error;
      if (!recognizedNetworkFailure(error)) throw new DocumentProblem("Embedding transport failed unexpectedly.",502);
      throw new IndependentRetrievalFailure(
        "OpenAI request interrupted. Usage may have been billed; retry explicitly.",
        502,
      );
    }
    if (!result || !Number.isInteger(result.status) || result.status < 100 || result.status > 599)
      throw new TypeError("Invalid embedding transport contract.");
    if (result.status !== 200)
      throw new IndependentRetrievalFailure(
        "OpenAI embeddings returned HTTP " +
          result.status +
          ". Verify access or retry.",
        result.status,
      );
    const body = result.body;
    if (
      !body || typeof body !== "object" || Array.isArray(body) ||
      body?.model !== profile.model ||
      !Array.isArray(body.data) ||
      body.data.length !== inputs.length
    )
      throw new IndependentRetrievalFailure(
        "OpenAI returned a mismatched model or response count.",
      );
    const vectors = new Array(inputs.length);
    for (const item of body.data) {
      if (
        !item || typeof item !== "object" || Array.isArray(item) ||
        !Number.isInteger(item.index) ||
        item.index < 0 ||
        item.index >= inputs.length ||
        vectors[item.index] ||
        !vectorValid(item.embedding, profile.dimensions)
      )
        throw new IndependentRetrievalFailure(
          "Invalid vector, dimensions or input index in provider response.",
        );
      vectors[item.index] = item.embedding;
    }
    const n = body.usage?.prompt_tokens;
    return {
      vectors,
      model: body.model,
      tokens: Number.isSafeInteger(n) && n >= 0 ? n : null,
      durationMs: Math.round(performance.now() - start),
    };
  }
  async embedOne(profile, text) {
    return this.embedBatch(profile, [text]);
  }
  async verify(profile) {
    if (!(await this.discover()).includes(profile.model))
      throw new DocumentProblem(
        "Model was not discovered for this account.",
        409,
      );
    const r = await this.embedOne(
      profile,
      "Knowledge Base embedding connectivity test.",
    );
    return {
      ...profile,
      actualTokens: r.tokens,
      cost: estimatedEmbeddingCost(r.tokens, profile.model),
      durationMs: r.durationMs,
      verifiedAt: new Date().toISOString(),
    };
  }
}
export function embeddingGroups(items) {
  const groups = [];
  let group = [],
    tokens = 0;
  for (const item of items) {
    if (item.tokens > 8191 || !item.tokens)
      throw new DocumentProblem(
        "A chunk exceeds the provider input limit or is empty. Regenerate smaller chunks.",
      );
    if (group.length === 64 || tokens + item.tokens > 65536) {
      groups.push(group);
      group = [];
      tokens = 0;
    }
    group.push(item);
    tokens += item.tokens;
  }
  if (group.length) groups.push(group);
  return groups;
}
