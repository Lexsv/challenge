import {
  createEmbeddingService,
  identity,
} from "./knowledge-embedding-service.mjs";
import { randomUUID } from "node:crypto";
import {
  collections,
  estimatedEmbeddingCost,
  embeddingModels,
} from "../src/embedding-config.ts";
import {
  selectModel,
  inputTokens,
  embeddingGroups,
} from "./knowledge-embeddings.mjs";
import { splitPages, samePayload } from "./knowledge-vector-store.mjs";
import { DocumentProblem } from "./knowledge-extraction.mjs";
import { sha } from "./knowledge-chunk-integrity.mjs";
const now = () => new Date().toISOString(),
  issue = (message, status = 409) => new DocumentProblem(message, status);
const activeIndex = "SELECT j.id AS job,j.document_id,d.file_name,j.batch_id,j.collection,j.model,j.dimensions,j.strategy FROM kb_index_jobs j JOIN knowledge_batches b USING(batch_id) JOIN knowledge_documents d USING(document_id) WHERE j.status='Indexed' AND j.verified=j.expected AND b.active=1 AND b.integrity='Passed' AND b.status='Approved' AND d.processing_status='Ready' AND b.source_hash=j.source_hash";
const ongoing =
  "('Ready for Indexing','Generating Embeddings','Uploading Vectors','Verifying Index')";
function pointPayload(c, b, p, date) {
  const fields = [
    "chunk_id",
    "document_id",
    "batch_id",
    "chunking_strategy",
    "chunk_index",
    "source",
    "title",
    "file_name",
    "section",
    "text",
    "character_count",
    "start_offset",
    "end_offset",
    "actual_overlap",
    "content_hash",
    "page_references",
  ];
  return {
    ...Object.fromEntries(fields.map((k) => [k, c[k]])),
    source_hash: b.source_hash,
    embedding_provider: p.provider,
    embedding_model: p.model,
    embedding_dimensions: p.dimensions,
    indexed_at: date,
  };
}
export function createRetrievalIndex(db) {
  const sql = s => db.prepare(s);
  return {
    activeBatches: () => sql(activeIndex).all(),
    retrievalChunk(id,collection,model) {
      const row = sql(`SELECT c.payload FROM (${activeIndex}) a
        JOIN kb_index_manifest m ON m.job=a.job JOIN knowledge_chunks c ON c.chunk_id=m.point AND c.batch_id=a.batch_id
        WHERE c.chunk_id=? AND a.collection=? AND a.model=?`).get(id,collection,model);
      return row ? JSON.parse(row.payload) : null;
    },
  };
}
export function createIndexService(db, chunks, provider, getStore) {
  db.exec(`CREATE TABLE IF NOT EXISTS kb_embedding_cache(identity TEXT PRIMARY KEY,vector BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS kb_index_jobs(id TEXT PRIMARY KEY,batch_id TEXT NOT NULL,document_id TEXT NOT NULL,strategy TEXT NOT NULL,model TEXT NOT NULL,dimensions INTEGER NOT NULL,collection TEXT NOT NULL,source_hash TEXT NOT NULL,status TEXT NOT NULL,expected INTEGER NOT NULL,verified INTEGER NOT NULL DEFAULT 0,uploaded INTEGER NOT NULL DEFAULT 0,requests INTEGER NOT NULL DEFAULT 0,generated INTEGER NOT NULL DEFAULT 0,reused INTEGER NOT NULL DEFAULT 0,tokens INTEGER NOT NULL DEFAULT 0,unknown_usage INTEGER NOT NULL DEFAULT 0,request_ms INTEGER NOT NULL DEFAULT 0,duration_ms INTEGER NOT NULL DEFAULT 0,rate REAL NOT NULL,created_at TEXT NOT NULL,indexed_at TEXT,error TEXT,owner INTEGER,cleanup INTEGER NOT NULL DEFAULT 0,UNIQUE(batch_id,model));
 CREATE TABLE IF NOT EXISTS kb_index_manifest(job TEXT NOT NULL REFERENCES kb_index_jobs(id) ON DELETE CASCADE,point TEXT NOT NULL,identity TEXT NOT NULL,PRIMARY KEY(job,point));
 CREATE TABLE IF NOT EXISTS kb_embedding_dispatch(job TEXT PRIMARY KEY REFERENCES kb_index_jobs ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS kb_index_estimates(job TEXT PRIMARY KEY REFERENCES kb_index_jobs ON DELETE CASCADE,estimated_tokens INTEGER NOT NULL,confirmed_at TEXT NOT NULL);
 CREATE TRIGGER IF NOT EXISTS kb_busy_index_batch BEFORE DELETE ON knowledge_batches WHEN EXISTS(SELECT 1 FROM kb_index_jobs WHERE batch_id=OLD.batch_id AND owner IS NOT NULL) BEGIN SELECT RAISE(ABORT,'Wait for indexing to finish before replacing this batch'); END;
 CREATE TRIGGER IF NOT EXISTS kb_index_retire AFTER DELETE ON knowledge_batches BEGIN UPDATE kb_index_jobs SET status='Outdated',owner=NULL WHERE batch_id=OLD.batch_id; END;
 CREATE TRIGGER IF NOT EXISTS kb_index_document_remove AFTER DELETE ON knowledge_documents BEGIN UPDATE kb_index_jobs SET status='Outdated',cleanup=1,owner=NULL WHERE document_id=OLD.document_id; END;`);
  const sql = (s) => db.prepare(s),
    tx = (fn) => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const v = fn();
        db.exec("COMMIT");
        return v;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    };
  const jobs = () =>
    sql("SELECT * FROM kb_index_jobs ORDER BY created_at DESC").all();
  const state = (id) => sql("SELECT * FROM kb_index_jobs WHERE id=?").get(id);
  const retrievalIndex=createRetrievalIndex(db);
  const manifest = (id) =>
    sql("SELECT point,identity FROM kb_index_manifest WHERE job=?").all(id);
  const cached = (id) =>
    sql("SELECT 1 FROM kb_embedding_cache WHERE identity=?").get(id);
  const generateMissing = createEmbeddingService({ sql, tx, cached, provider });
  let running = Promise.resolve(),
    closed = false;
  const verified = new Map(),
    quotes = new Map();
  for (const j of jobs().filter((j) => j.owner)) {
    let alive = true;
    try {
      process.kill(j.owner, 0);
    } catch (e) {
      alive = e.code !== "ESRCH";
    }
    if (!alive) {
      if (sql("SELECT 1 FROM kb_embedding_dispatch WHERE job=?").get(j.id)) {
        sql("UPDATE kb_index_jobs SET unknown_usage=1 WHERE id=?").run(j.id);
        sql("DELETE FROM kb_embedding_dispatch WHERE job=?").run(j.id);
      }
      sql(
        "UPDATE kb_index_jobs SET status=?,owner=NULL,error=? WHERE id=?",
      ).run(
        j.uploaded ||
          ["Uploading Vectors", "Verifying Index"].includes(j.status)
          ? "Partially Indexed"
          : "Failed",
        "Interrupted. Reconcile or confirm a retry. An interrupted provider request may have incurred usage.",
        j.id,
      );
    }
  }
  const currentChecks = () =>
    Object.fromEntries(
      [...verified]
        .filter(([, v]) => v.revision === provider.revision)
        .map(([key, v]) => [key, v.receipt]),
    );
  async function verify(model) {
    const revision = provider.revision;
    const receipt = await provider.verify(selectModel(model));
    if (revision !== provider.revision)
      throw issue(
        "OpenAI connection changed. Verify the selected model again.",
      );
    verified.set(model, { revision, receipt });
    return receipt;
  }
  function selected(strategy, ids) {
    if (
      !Object.hasOwn(collections, strategy) ||
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 500 ||
      new Set(ids).size !== ids.length ||
      ids.some((x) => typeof x !== "string")
    )
      throw issue("Select current approved batches.", 400);
    return ids.map((id) => {
      const b = chunks.approvedBatch(id);
      if (b.strategy !== strategy) throw issue("Batch strategy changed.");
      return b;
    });
  }
  function plan(strategy, ids, model) {
    const p = selectModel(model),
      bs = selected(strategy, ids),
      seen = new Set();
    let tokens = 0,
      total = 0,
      indexed = 0;
    for (const b of bs) {
      const j = sql(
        "SELECT * FROM kb_index_jobs WHERE batch_id=? AND model=?",
      ).get(b.batch_id, model);
      if (j?.status === "Indexed") indexed += j.verified;
      for (const c of b.chunks) {
        if (c.content_hash !== sha(c.text))
          throw issue("Chunk content hash mismatch.");
        total++;
        const k = identity(p, c.content_hash);
        if (seen.has(k) || cached(k)) continue;
        seen.add(k);
        const n = inputTokens(c.text);
        embeddingGroups([{ tokens: n }]);
        tokens += n;
      }
    }
    return {
      strategy,
      model,
      dimensions: p.dimensions,
      provider: p.provider,
      collection: collections[strategy],
      documents: bs.map((b) => ({
        id: b.document_id,
        batch: b.batch_id,
        title: b.chunks[0].file_name,
      })),
      total,
      indexed,
      required: seen.size,
      reusable: total - seen.size,
      tokens,
      cost: estimatedEmbeddingCost(tokens, model),
    };
  }
  async function quote(strategy, ids, model) {
    const details = plan(strategy, ids, model);
    await getStore().collection(details.collection, selectModel(model));
    if (!currentChecks()[model])
      throw issue("Verify the selected embedding model before indexing.");
    for (const [k, v] of quotes) if (v.expires < Date.now()) quotes.delete(k);
    if (quotes.size > 128) quotes.delete(quotes.keys().next().value);
    const ticket = randomUUID();
    quotes.set(ticket, {
      revision: provider.revision,
      ids: [...ids],
      details,
      expires: Date.now() + 300000,
    });
    return { ...details, ticket };
  }
  const setStage = (id, s) => {
    if (
      !sql("UPDATE kb_index_jobs SET status=? WHERE id=? AND owner=?").run(
        s,
        id,
        process.pid,
      ).changes
    )
      throw issue("Indexing batch is no longer current.");
  };
  async function cleanup(documentId) {
    for (const j of jobs().filter(
      (j) => j.cleanup && (!documentId || j.document_id === documentId),
    )) {
      const adapter = getStore(),
        p = selectModel(j.model);
      await adapter.collection(j.collection, p);
      await adapter.removeOwned(
        j.collection,
        manifest(j.id).map((m) => m.point),
        {
          document_id: j.document_id,
          batch_id: j.batch_id,
          source_hash: j.source_hash,
          embedding_model: j.model,
        },
      );
      tx(() => {
        sql("DELETE FROM kb_index_jobs WHERE id=? AND cleanup=1").run(j.id);
        sql(
          "DELETE FROM kb_embedding_cache WHERE NOT EXISTS(SELECT 1 FROM kb_index_manifest m WHERE m.identity=kb_embedding_cache.identity)",
        ).run();
      });
    }
  }
  async function execute(id) {
    const j = state(id);
    if (!j?.owner) return;
    const p = selectModel(j.model),
      start = performance.now();
    try {
      const b = chunks.approvedBatch(j.batch_id),
        adapter = getStore();
      await adapter.collection(j.collection, p);
      setStage(id, "Generating Embeddings");
      await generateMissing(b, p, j, () => chunks.approvedBatch(j.batch_id));
      setStage(id, "Uploading Vectors");
      const points = b.chunks.map((c) => ({
        id: c.chunk_id,
        payload: pointPayload(c, b, p, j.created_at),
      }));
      let uploaded = 0;
      for (const page of splitPages(points)) {
        chunks.approvedBatch(j.batch_id);
        const existing = await adapter.get(
          j.collection,
          page.map((x) => x.id),
        );
        const expected = new Map(page.map((x) => [x.id, x.payload]));
        if (
          existing.some((x) => {
            const e = expected.get(x.id);
            return (
              !e ||
              !samePayload(
                {
                  document_id: e.document_id,
                  batch_id: e.batch_id,
                  content_hash: e.content_hash,
                  source_hash: e.source_hash,
                  embedding_model: p.model,
                },
                x.payload,
              )
            );
          })
        )
          throw issue(
            "An existing point has incompatible ownership or model. Review before indexing.",
          );
        const vectors = page.map((point) => {
          const bytes = sql(
            "SELECT vector FROM kb_embedding_cache WHERE identity=?",
          ).get(identity(p, point.payload.content_hash)).vector;
          return {
            ...point,
            vector: Array.from(new Float32Array(Uint8Array.from(bytes).buffer)),
          };
        });
        await adapter.put(j.collection, vectors);
        uploaded += page.length;
        sql("UPDATE kb_index_jobs SET uploaded=? WHERE id=?").run(uploaded, id);
      }
      setStage(id, "Verifying Index");
      await adapter.verify(j.collection, points, p, b.batch_id);
      tx(() => {
        chunks.approvedBatch(j.batch_id);
        sql(
          "UPDATE kb_index_jobs SET status='Indexed',verified=expected,indexed_at=?,error=NULL,owner=NULL WHERE id=?",
        ).run(now(), id);
        sql(
          "UPDATE kb_index_jobs SET cleanup=1 WHERE document_id=? AND strategy=? AND status='Outdated' AND id<>?",
        ).run(b.document_id, b.strategy, id);
      });
      try {
        await cleanup(j.document_id);
      } catch {
        sql("UPDATE kb_index_jobs SET error=? WHERE id=?").run(
          "Replacement verified. Superseded point cleanup is pending.",
          id,
        );
      }
    } catch (e) {
      if (sql("SELECT 1 FROM kb_embedding_dispatch WHERE job=?").get(id)) {
        sql("UPDATE kb_index_jobs SET unknown_usage=1 WHERE id=?").run(id);
        sql("DELETE FROM kb_embedding_dispatch WHERE job=?").run(id);
      }
      const row = state(id);
      if (row?.owner)
        sql(
          "UPDATE kb_index_jobs SET status=?,verified=0,error=?,owner=NULL WHERE id=?",
        ).run(
          ["Uploading Vectors", "Verifying Index"].includes(row.status) ||
            row.uploaded
            ? "Partially Indexed"
            : "Failed",
          e instanceof DocumentProblem
            ? e.message
            : "Indexing interrupted. Reconcile or confirm a retry.",
          id,
        );
    } finally {
      sql("UPDATE kb_index_jobs SET duration_ms=duration_ms+? WHERE id=?").run(
        Math.round(performance.now() - start),
        id,
      );
    }
  }
  function confirm(ticket) {
    if (closed) throw issue("Backend is shutting down.");
    const q = quotes.get(ticket);
    quotes.delete(ticket);
    if (!q || q.expires < Date.now())
      throw issue("Estimate expired. Review a fresh estimate.");
    const { strategy, model } = q.details;
    if (!currentChecks()[model] || q.revision !== provider.revision)
      throw issue("OpenAI verification has changed. Review a fresh estimate.");
    const ids = tx(() => {
      const fresh = plan(strategy, q.ids, model);
      if (jobs().some((j) => q.ids.includes(j.batch_id) && j.owner))
        throw issue("Indexing already in progress.");
      if (fresh.tokens > q.details.tokens)
        throw issue("Estimate increased. Review the updated cost.");
      const quotedContent = new Set();
      return selected(strategy, q.ids)
        .map((b) => {
          let j = sql(
            "SELECT * FROM kb_index_jobs WHERE batch_id=? AND model=?",
          ).get(b.batch_id, model);
          if (j?.status === "Indexed") return null;
          if (!j) {
            const id = randomUUID();
            sql(
              "INSERT INTO kb_index_jobs(id,batch_id,document_id,strategy,model,dimensions,collection,source_hash,status,expected,rate,created_at,owner) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            ).run(
              id,
              b.batch_id,
              b.document_id,
              strategy,
              model,
              fresh.dimensions,
              fresh.collection,
              b.source_hash,
              "Ready for Indexing",
              b.chunks.length,
              embeddingModels[model].inputPerMillion,
              now(),
              process.pid,
            );
            j = state(id);
            const add = sql("INSERT INTO kb_index_manifest VALUES(?,?,?)");
            for (const c of b.chunks)
              add.run(
                id,
                c.chunk_id,
                identity(selectModel(model), c.content_hash),
              );
          } else
            sql(
              "UPDATE kb_index_jobs SET status='Ready for Indexing',error=NULL,owner=? WHERE id=?",
            ).run(process.pid, j.id);
          let estimated = 0;
          for (const c of b.chunks) {
            const key = identity(selectModel(model), c.content_hash);
            if (!quotedContent.has(key) && !cached(key)) {
              estimated += inputTokens(c.text);
              quotedContent.add(key);
            }
          }
          sql("INSERT OR REPLACE INTO kb_index_estimates VALUES(?,?,?)").run(
            j.id,
            estimated,
            now(),
          );
          return j.id;
        })
        .filter(Boolean);
    });
    for (const id of ids) running = running.then(() => execute(id));
    return { jobs: ids };
  }
  async function reconcile() {
    if (jobs().some((j) => j.owner))
      throw issue("Wait for indexing to finish before verifying indexes.");
    for (const j of jobs().filter(
      (j) => !j.owner && !j.cleanup && j.status !== "Outdated",
    )) {
      let b;
      try {
        b = chunks.approvedBatch(j.batch_id);
      } catch {
        continue;
      }
      const adapter = getStore(),
        p = selectModel(j.model);
      try {
        await adapter.collection(j.collection, p);
      } catch (e) {
        if (e.status === 409)
          sql(
            "UPDATE kb_index_jobs SET status='Outdated',verified=0,error=? WHERE id=? AND owner IS NULL",
          ).run(
            "Collection contract is missing or incompatible. Explicit migration or reindexing required.",
            j.id,
          );
        throw e;
      }
      try {
        await adapter.verify(
          j.collection,
          b.chunks.map((c) => ({
            id: c.chunk_id,
            payload: pointPayload(c, b, p, j.created_at),
          })),
          p,
          b.batch_id,
        );
      } catch (e) {
        if (e.status === 409)
          sql(
            "UPDATE kb_index_jobs SET status='Partially Indexed',verified=0,error=? WHERE id=? AND owner IS NULL AND status<>'Outdated'",
          ).run("Point verification failed. Review and confirm repair.", j.id);
        else throw e;
        continue;
      }
      tx(() => {
        chunks.approvedBatch(j.batch_id);
        sql(
          "UPDATE kb_index_jobs SET status='Indexed',verified=expected,uploaded=expected,indexed_at=coalesce(indexed_at,?),error=NULL WHERE id=? AND owner IS NULL AND status<>'Outdated'",
        ).run(now(), j.id);
        sql(
          "UPDATE kb_index_jobs SET cleanup=1 WHERE document_id=? AND strategy=? AND status='Outdated'",
        ).run(j.document_id, j.strategy);
      });
    }
    return { checked: true };
  }
  return {
    verify,
    quote,
    plan,
    confirm,
    reconcile,
    cleanup,
    discover: () => provider.discover(true),
    async connection(strategy, model) {
      if (!Object.hasOwn(collections, strategy))
        throw issue("Unknown chunk strategy.");
      return getStore().collection(collections[strategy], selectModel(model));
    },
    status: () => ({
      checks: currentChecks(),
      eligible: retrievalIndex.activeBatches(),
      jobs: jobs().map(({ owner, ...j }) => ({
        ...j,
        tokens: j.unknown_usage ? null : j.tokens,
        cost: j.unknown_usage ? null : (j.tokens * j.rate) / 1e6,
        averageMs: j.requests ? j.request_ms / j.requests : null,
      })),
    }),
    beforeRemove(id) {
      if (
        sql(
          "SELECT 1 FROM kb_index_jobs WHERE document_id=? AND status IN " +
            ongoing,
        ).get(id)
      )
        throw issue(
          "Wait for indexing to finish before removing this document.",
        );
    },
    ...retrievalIndex,
    idle: () => running,
    async close() {
      closed = true;
      await running;
    },
  };
}
