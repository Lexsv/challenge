export const embeddingModels = {
  "text-embedding-3-small": { dimensions: 1536, inputPerMillion: 0.02 },
  "text-embedding-3-large": { dimensions: 3072, inputPerMillion: 0.13 },
  "text-embedding-ada-002": { dimensions: 1536, inputPerMillion: 0.1 },
} as const;
export type EmbeddingModel = keyof typeof embeddingModels;
export const defaultEmbeddingModel: EmbeddingModel = "text-embedding-3-small";
export const embeddingTariffDate = "2026-11-30";
export const indexRoute = "/api/knowledge/index";
export const collections = {
  "Fixed Size": "challenge_kb_fixed",
  "Structure-based": "challenge_kb_structured",
} as const;
export const isEmbeddingModel = (id: string): id is EmbeddingModel =>
  Object.hasOwn(embeddingModels, id);
export function embeddingPricing(provider: string, model: string) {
  return provider === "openai" && isEmbeddingModel(model)
    ? {
        inputPerMillion: embeddingModels[model].inputPerMillion,
        currency: "USD",
        asOf: embeddingTariffDate,
      }
    : undefined;
}
export function estimatedEmbeddingCost(
  tokens: number | null,
  model: EmbeddingModel,
) {
  return tokens === null
    ? null
    : (tokens * embeddingModels[model].inputPerMillion) / 1_000_000;
}
