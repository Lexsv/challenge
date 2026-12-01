import {
  collections,
  estimatedEmbeddingCost,
} from "../src/embedding-config.ts";
import { selectModel } from "./knowledge-embeddings.mjs";
import { embedQuestion } from "./knowledge-embedding-service.mjs";
import { DocumentProblem } from "./knowledge-extraction.mjs";

// Vector ranking belongs to Qdrant. Text and provenance come from the verified local manifest.
export class RetrievalService {
  constructor(index, embeddingProvider, getStore) {
    Object.assign(this, { index, embeddingProvider, getStore });
  }
  async retrieve(q, stats) {
    const name = collections[q.strategy];
    const eligible = this.index
      .activeBatches()
      .filter((b) => b.collection === name);
    stats.collection = name;
    const documents = new Map(
      eligible.map((b) => [b.document_id, b.file_name]),
    );
    const ids = q.documentIds ?? [...documents.keys()];
    stats.eligibleDocuments = documents.size;
    stats.selectionMode = q.documentIds == null ? "all" : "selected";
    if (
      q.documentIds != null &&
      (!Array.isArray(ids) ||
        !ids.length ||
        new Set(ids).size !== ids.length ||
        ids.some((id) => typeof id !== "string" || !documents.has(id)))
    )
      throw new DocumentProblem(
        "Select eligible indexed documents for this strategy. The selection is empty, invalid or has changed.",
        400,
      );
    stats.selectedDocuments = ids.map((id) => ({
      id,
      file_name: documents.get(id),
    }));
    stats.selectedCount = ids.length;
    stats.topK = q.topK;
    stats.threshold = q.threshold;
    const chosen = new Set(ids);
    const batches = eligible.filter((b) => chosen.has(b.document_id));
    if (!batches.length) return [];
    const profile = selectModel(batches[0].model);
    if (
      batches.some(
        (b) =>
          b.model !== profile.model ||
          b.dimensions !== profile.dimensions ||
          b.strategy !== q.strategy,
      )
    )
      throw new DocumentProblem(
        "Active batches have incompatible embedding configurations.",
        409,
      );
    stats.embeddingModel = profile.model;
    const store = this.getStore();
    await store.collection(name, profile);
    const vector = await embedQuestion(
      this.embeddingProvider,
      profile,
      q.question,
      stats,
    );
    stats.embeddingCost = estimatedEmbeddingCost(
      stats.embeddingTokens,
      profile.model,
    );
    const tick = performance.now();
    try {
      const hits = await store.search(
        name,
        vector,
        batches.map((b) => b.batch_id),
        q.topK,
        q.threshold,
        ids,
      );
      const allowed = new Set(batches.map((b) => b.batch_id));
      return hits.map(({ id, score }, i) => {
        const chunk = this.index.retrievalChunk(id, name, profile.model);
        if (
          !chunk ||
          !allowed.has(chunk.batch_id) ||
          !chosen.has(chunk.document_id) ||
          !Number.isFinite(score) ||
          (q.threshold !== null && score < q.threshold)
        )
          throw new DocumentProblem(
            "The search result no longer matches the active index. Check index reconciliation and retry.",
            409,
          );
        const {
          chunk_id,
          document_id,
          batch_id,
          source,
          title,
          file_name,
          section,
          page_references,
          text,
          chunking_strategy,
        } = chunk;
        return {
          ref: "S" + (i + 1),
          chunk_id,
          document_id,
          batch_id,
          source,
          title,
          file_name,
          section,
          page_references,
          text,
          chunking_strategy,
          score,
        };
      });
    } finally {
      stats.retrievalMs = Math.round(performance.now() - tick);
    }
  }
  checkCurrent(sources, stats) {
    if (
      sources.some(
        (s) =>
          !this.index.retrievalChunk(
            s.chunk_id,
            stats.collection,
            stats.embeddingModel,
          ),
      )
    )
      throw new DocumentProblem(
        "The selected index changed during the request. Submit the question again.",
        409,
      );
  }
}
