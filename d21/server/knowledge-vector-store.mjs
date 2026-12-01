import { QdrantClient } from "@qdrant/js-client-rest";
import { DocumentProblem } from "./knowledge-extraction.mjs";
import { vectorValid } from "./knowledge-embeddings.mjs";
export const splitPages = (a, n = 64) =>
  Array.from({ length: Math.ceil(a.length / n) }, (_, i) =>
    a.slice(i * n, (i + 1) * n),
  );
const fail = (msg, status = 503) => new DocumentProblem(msg, status);
export function samePayload(expected, actual) {
  return Object.entries(expected).every(
    ([k, v]) => JSON.stringify(actual?.[k]) === JSON.stringify(v),
  );
}
/** VectorStore boundary for local Qdrant. Management never drops or recreates a collection. */
/** @implements {import("./knowledge-vector-contracts.ts").VectorStore} */
export class QdrantVectorStore {
  constructor(client) {
    this.client = client;
  }
  static configured() {
    const url = new URL(process.env.QDRANT_URL || "http://127.0.0.1:6333");
    if (
      ![
        "127.0.0.1",
        "localhost",
        "qdrant",
        "challenge-qdrant",
        "host.docker.internal",
      ].includes(url.hostname) ||
      url.protocol !== "http:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
      throw fail("Use an approved local Qdrant endpoint.");
    if (!process.env.QDRANT_API_KEY)
      throw fail("Qdrant local environment is unavailable.");
    return new QdrantVectorStore(
      new QdrantClient({
        url: url.origin,
        headers: { "api-key": process.env.QDRANT_API_KEY },
        checkCompatibility: false,
        timeout: 12000,
      }),
    );
  }
  async safe(fn) {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof DocumentProblem) throw e;
      throw fail(
        "Qdrant request failed" +
          (Number.isInteger(e.status) ? " (HTTP " + e.status + ")" : "") +
          ". Check local service and authentication.",
      );
    }
  }
  async collection(name, profile, create = false) {
    return this.safe(async () => {
      if (!(await this.client.collectionExists(name)).exists) {
        if (!create)
          throw fail(
            "Collection is missing. Initialize the local collections.",
            409,
          );
        try {
          await this.client.createCollection(name, {
            vectors: { size: profile.dimensions, distance: "Cosine" },
            metadata: {
              embedding_provider: profile.provider,
              embedding_model: profile.model,
              embedding_dimensions: profile.dimensions,
            },
          });
        } catch (e) {
          if (e.status !== 409) throw e;
        }
      }
      const info = await this.client.getCollection(name),
        v = info.config.params.vectors,
        m = info.config.metadata;
      if (
        v?.size !== profile.dimensions ||
        v?.distance !== "Cosine" ||
        m?.embedding_provider !== profile.provider ||
        m?.embedding_model !== profile.model ||
        m?.embedding_dimensions !== profile.dimensions
      )
        throw fail(
          "Collection embedding space is incompatible. Explicit model migration and reindexing are required.",
          409,
        );
      return {
        name,
        model: m.embedding_model,
        dimensions: v.size,
        distance: v.distance,
        points: info.points_count,
        status: info.status,
      };
    });
  }
  async search(name, vector, batches, limit, threshold, documentIds) {
    return this.safe(async () => (await this.client.query(name, {
      query: vector, limit, filter: {must:[{key:"batch_id",match:{any:batches}}, {key:"document_id",match:{any:documentIds}}]},
      with_payload: false, with_vector: false,
      ...(threshold === null ? {} : {score_threshold:threshold}),
    })).points);
  }
  async get(name, ids, vectors = false) {
    return this.safe(() =>
      this.client.retrieve(name, {
        ids,
        with_payload: true,
        with_vector: vectors,
      }),
    );
  }
  async put(name, points) {
    return this.safe(() => this.client.upsert(name, { wait: true, points }));
  }
  async countBatch(name, batch) {
    return this.safe(
      async () =>
        (
          await this.client.count(name, {
            exact: true,
            filter: { must: [{ key: "batch_id", match: { value: batch } }] },
          })
        ).count,
    );
  }
  async verify(name, points, profile, batch) {
    for (const page of splitPages(points)) {
      const rows = await this.get(
          name,
          page.map((p) => p.id),
          true,
        ),
        byId = new Map(rows.map((p) => [p.id, p]));
      for (const p of page) {
        const r = byId.get(p.id);
        if (
          !r ||
          !samePayload(p.payload, r.payload) ||
          !vectorValid(r.vector, profile.dimensions)
        )
          throw fail(
            "Stored point identity, payload or vector verification failed.",
            409,
          );
      }
    }
    if ((await this.countBatch(name, batch)) !== points.length)
      throw fail("Qdrant batch count differs from the SQLite manifest.", 409);
  }
  async removeOwned(name, ids, owner) {
    for (const page of splitPages(ids)) {
      const rows = await this.get(name, page);
      if (rows.some((p) => !samePayload(owner, p.payload)))
        throw fail("Point ownership mismatch. Cleanup requires review.", 409);
      if (rows.length)
        await this.safe(() =>
          this.client.delete(name, {
            wait: true,
            filter: {
              must: [
                { has_id: rows.map((p) => p.id) },
                ...Object.entries(owner).map(([key, value]) => ({
                  key,
                  match: { value },
                })),
              ],
            },
          }),
        );
      if ((await this.get(name, page)).length)
        throw fail("Point cleanup remains incomplete.");
    }
  }
}
