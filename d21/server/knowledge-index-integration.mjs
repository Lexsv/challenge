import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { createIndexService } from "./knowledge-index.mjs";
import { indexRoutes } from "./knowledge-index-routes.mjs";
import {
  selectModel,
  inputTokens,
  embeddingGroups,
  OpenAIEmbeddingProvider,
  vectorValid,
} from "./knowledge-embeddings.mjs";
import { QdrantVectorStore } from "./knowledge-vector-store.mjs";
import { DocumentProblem } from "./knowledge-extraction.mjs";
import { sha } from "./knowledge-chunk-integrity.mjs";
import {
  defaultEmbeddingModel as model,
  collections,
} from "../src/embedding-config.ts";
const p = selectModel(model),
  strategy = "Fixed Size",
  name = collections[strategy];
const vector = () => [1, ...Array(1535).fill(0)];
test("OpenAI discovers only embedding models and validates order, dimension, model and optional reported usage", async () => {
  let body;
  const transport = {
    discoverOpenAI: async () => ({
      status: 200,
      body: { ids: ["gpt-4o", model, "text-embedding-ada-002"] },
    }),
    embedOpenAI: async () => ({ status: 200, body }),
  };
  const provider = new OpenAIEmbeddingProvider(transport);
  assert.deepEqual(await provider.discover(), [
    model,
    "text-embedding-ada-002",
  ]);
  body = {
    model,
    data: [{ index: 0, embedding: vector() }],
    usage: { prompt_tokens: 6 },
  };
  const probe = await provider.verify(p);
  assert.equal(probe.cost, 0.00000012);
  assert.equal(probe.actualTokens, 6);
  assert.equal(probe.dimensions, 1536);
  body = {
    model,
    data: [
      { index: 1, embedding: vector().reverse() },
      { index: 0, embedding: vector() },
    ],
  };
  const r = await provider.embedBatch(p, ["a", "b"]);
  assert.equal(r.tokens, null);
  assert.equal(r.vectors[0][0], 1);
  for (const bad of [
    { ...body, model: "wrong" },
    { model, data: [{ index: 0, embedding: [1] }] },
    { model, data: [{ index: 0, embedding: [NaN, ...vector().slice(1)] }] },
    { model, data: [{ index: 1, embedding: vector() }] },
  ]) {
    body = bad;
    await assert.rejects(provider.embedOne(p, "x"));
  }
  transport.embedOpenAI = async () => ({ status: 403 });
  await assert.rejects(provider.embedOne(p, "text"), /HTTP 403/);
  assert.throws(() => selectModel("gpt-4o"));
  assert.throws(() => embeddingGroups([{ tokens: 8192 }]));
  assert.equal(embeddingGroups(Array(65).fill({ tokens: 1 })).length, 2);
  assert.ok(inputTokens("Café 東京") > 0);
  assert.ok(!vectorValid(Array(1536).fill(0), 1536));
});
test("official client adapter requires exact collection contract, never replaces incompatible collections", async () => {
  let exists = false,
    config,
    count = 0;
  const client = {
    collectionExists: async () => ({ exists }),
    createCollection: async (n, x) => {
      exists = true;
      count++;
      config = { params: { vectors: x.vectors }, metadata: x.metadata };
    },
    getCollection: async () => ({ config, points_count: 0, status: "green" }),
  };
  const store = new QdrantVectorStore(client);
  await assert.rejects(store.collection(name, p), /missing/);
  await store.collection(name, p, true);
  await store.collection(name, p, true);
  assert.equal(count, 1);
  await assert.rejects(
    store.collection(name, selectModel("text-embedding-ada-002"), true),
    /incompatible/,
  );
  config.metadata = null;
  await assert.rejects(store.collection(name, p, true), /incompatible/);
  assert.equal(count, 1);
  client.collectionExists = async () => {
    throw Object.assign(Error("private service error"), { status: 403 });
  };
  await assert.rejects(
    store.collection(name, p),
    (e) => e.message.includes("403") && !e.message.includes("private"),
  );
});
function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "PRAGMA foreign_keys=ON; CREATE TABLE knowledge_documents(document_id TEXT PRIMARY KEY,processing_status TEXT,file_name TEXT);CREATE TABLE knowledge_batches(batch_id TEXT PRIMARY KEY,document_id TEXT REFERENCES knowledge_documents ON DELETE CASCADE,active INTEGER,integrity TEXT,status TEXT,source_hash TEXT); CREATE TABLE knowledge_chunks(chunk_id TEXT PRIMARY KEY,batch_id TEXT REFERENCES knowledge_batches ON DELETE CASCADE,payload TEXT);",
  );
  const batches = new Map(),
    points = new Map();
  const provider = {
    calls: 0,
    verify: async () => ({ ...p, actualTokens: 6, cost: 0.00000012 }),
    discover: async () => [model],
    async embedBatch(p, inputs) {
      this.calls++;
      return {
        vectors: inputs.map(vector),
        tokens: inputs.length * 2,
        durationMs: 7,
      };
    },
  };
  function add(docId, words, strat = strategy) {
    const id = randomUUID();
    db.prepare(
      "INSERT OR IGNORE INTO knowledge_documents(document_id,processing_status) VALUES(?,'Ready')",
    ).run(docId);
    db.prepare(
      "INSERT INTO knowledge_batches VALUES(?,?,1,'Passed','Approved',?)",
    ).run(id, docId, sha(words.join("")));
    const b = {
      batch_id: id,
      document_id: docId,
      source_hash: sha(words.join("")),
      strategy: strat,
      chunks: words.map((text, i) => ({
        chunk_id: randomUUID(),
        batch_id: id,
        document_id: docId,
        chunking_strategy: strat,
        chunk_index: i,
        text,
        source: "upload",
        title: "Sample",
        section: null,
        file_name: "sample.md",
        character_count: text.length,
        start_offset: i,
        end_offset: i + text.length,
        actual_overlap: 0,
        content_hash: sha(text),
        page_references: [],
      })),
    };
    for (const chunk of b.chunks) db.prepare("INSERT INTO knowledge_chunks VALUES(?,?,?)").run(chunk.chunk_id,id,JSON.stringify(chunk));
    batches.set(id, b);
    return b;
  }
  const store = {
    collection: async (n, pr) => {
      if (pr.model !== model) throw new DocumentProblem("incompatible", 409);
    },
    get: async (n, ids) => ids.map((i) => points.get(n + i)).filter(Boolean),
    async put(n, ps) {
      for (const pt of ps) points.set(n + pt.id, structuredClone(pt));
      if (this.fail) throw new DocumentProblem("Qdrant unavailable", 503);
    },
    async verify(n, ps, pr, id) {
      for (const pt of ps) {
        const v = points.get(n + pt.id);
        if (
          v?.payload.content_hash !== pt.payload.content_hash ||
          v?.payload.batch_id !== id ||
          !vectorValid(v?.vector, pr.dimensions)
        )
          throw new DocumentProblem("Missing point", 409);
      }
    },
    async removeOwned(n, ids, owner) {
      if (this.deleteFailure)
        throw new DocumentProblem("Removal unavailable", 503);
      for (const id of ids) {
        const v = points.get(n + id);
        if (v) assert.equal(v.payload.batch_id, owner.batch_id);
        points.delete(n + id);
      }
    },
  };
  const approved = {
    approvedBatch(id) {
      const row = db
        .prepare(
          "SELECT * FROM knowledge_batches WHERE batch_id=? AND active=1 AND integrity='Passed' AND status='Approved'",
        )
        .get(id);
      if (!row) throw new DocumentProblem("Approval required", 409);
      return batches.get(id);
    },
  };
  const open = () => createIndexService(db, approved, provider, () => store);
  let service = open();
  async function start(b) {
    const q = await service.quote(b.strategy, [b.batch_id], model);
    const result = service.confirm(q.ticket);
    await service.idle();
    return result;
  }
  return {
    db,
    provider,
    store,
    points,
    add,
    start,
    get service() {
      return service;
    },
    async reopen() {
      await service.close();
      service = open();
    },
  };
}
test("confirmed indexing reuses cached embeddings, preserves UUID occurrences and safe replacements", async () => {
  const f = setup(),
    a = f.add("retail", ["Opening hours", "Opening hours"]);
  assert.equal(f.service.plan(strategy, [a.batch_id], model).required, 1);
  await assert.rejects(
    f.service.quote(strategy, [a.batch_id], model),
    /Verify/,
  );
  await f.service.verify(model);
  const q = await f.service.quote(strategy, [a.batch_id], model);
  const q2 = await f.service.quote(strategy, [a.batch_id], model);
  assert.equal(q.reusable, 1);
  assert.equal(q.tokens, inputTokens("Opening hours"));
  f.service.confirm(q.ticket);
  assert.throws(() => f.service.confirm(q.ticket), /expired/);
  assert.throws(() => f.service.confirm(q2.ticket), /progress/);
  assert.throws(() => f.service.beforeRemove("retail"), /finish/);
  await f.service.idle();
  assert.equal(f.service.activeBatches().length, 1);
  assert.equal(f.points.size, 2);
  let job = f.service.status().jobs[0];
  assert.equal(job.generated, 1);
  assert.equal(job.tokens, 2);
  assert.equal(job.cost, 0.00000004);
  assert.equal(job.averageMs, 7);
  assert.deepEqual((await f.start(a)).jobs, []);
  assert.equal(f.provider.calls, 1);
  const b = f.add("retail", ["Opening hours"], "Structure-based");
  await f.start(b);
  assert.equal(f.provider.calls, 1);
  assert.equal(f.points.size, 3);
  const other = { id: randomUUID(), payload: { batch_id: "unrelated" } };
  f.points.set(name + other.id, other);
  f.db
    .prepare("DELETE FROM knowledge_batches WHERE batch_id=?")
    .run(a.batch_id);
  assert.equal(
    f.service.status().jobs.find((j) => j.batch_id === a.batch_id).status,
    "Outdated",
  );
  assert.equal(f.points.size, 4);
  const fresh = f.add("retail", ["Changed schedule"]);
  f.store.fail = true;
  await f.start(fresh);
  assert.ok(f.points.has(name + a.chunks[0].chunk_id));
  assert.equal(
    f.service.status().jobs.find((j) => j.batch_id === fresh.batch_id).status,
    "Partially Indexed",
  );
  const paid = f.provider.calls;
  await f.reopen();
  await f.service.verify(model);
  f.store.fail = false;
  await f.start(fresh);
  assert.equal(f.provider.calls, paid);
  assert.equal(f.points.size, 3);
  assert.ok(f.points.has(name + other.id));
  const id = fresh.chunks[0].chunk_id,
    stored = f.points.get(name + id);
  assert.deepEqual(stored.payload.page_references, []);
  assert.equal(stored.payload.text, "Changed schedule");
  assert.equal(stored.payload.embedding_provider, "openai");
  assert.equal(stored.payload.embedding_dimensions, 1536);
  f.points.delete(name + id);
  await f.service.reconcile();
  assert.equal(f.service.activeBatches().length, 1);
  await f.start(fresh);
  assert.equal(f.provider.calls, paid);
  f.db
    .prepare("DELETE FROM knowledge_documents WHERE document_id=?")
    .run("retail");
  f.store.deleteFailure = true;
  await assert.rejects(f.service.cleanup("retail"));
  assert.ok(f.service.status().jobs.every((j) => j.cleanup));
  f.store.deleteFailure = false;
  await f.service.cleanup();
  assert.equal(f.service.status().jobs.length, 0);
  assert.equal(f.points.size, 1);
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM kb_embedding_cache").get().n,
    0,
  );
  await f.service.close();
  f.db.close();
});
test("recovery, missing approval and confirmation routes fail closed", async () => {
  const f = setup(),
    b = f.add("doc", ["Hello"]);
  await f.service.verify(model);
  const q = await f.service.quote(strategy, [b.batch_id], model);
  f.db.prepare("UPDATE knowledge_batches SET status='Pending Approval'").run();
  assert.throws(() => f.service.confirm(q.ticket), /Approval/);
  f.db.prepare("UPDATE knowledge_batches SET status='Approved'").run();
  await f.start(b);
  f.db.exec(
    "UPDATE kb_index_jobs SET owner=2147483647,status='Uploading Vectors',uploaded=1",
  );
  await f.reopen();
  assert.equal(f.service.status().jobs[0].status, "Partially Indexed");
  await f.service.reconcile();
  assert.equal(f.service.activeBatches().length, 1);
  assert.equal(f.provider.calls, 1);
  const route = indexRoutes(f.service);
  let status;
  await route(
    {
      headers: { host: "other.invalid" },
      socket: { remoteAddress: "127.0.0.1" },
    },
    "/api/knowledge/index",
    (s) => (status = s),
  );
  assert.equal(status, 403);
  await f.service.close();
  f.db.close();
});

test("rate limit backoff, missing usage, and stale credential confirmations", async () => {
  const f = setup(),
    b = f.add("fixture", ["fixture text"]);
  f.provider.revision = 1;
  await f.service.verify(model);
  const stale = await f.service.quote(strategy, [b.batch_id], model);
  f.provider.revision = 2;
  assert.throws(() => f.service.confirm(stale.ticket), /verification/);
  await f.service.verify(model);
  f.provider.embedBatch = async () => {
    if (++f.provider.calls === 1)
      throw new DocumentProblem("rate limited", 429);
    return { vectors: [vector()], tokens: null, durationMs: 3 };
  };
  await f.start(b);
  const job = f.service.status().jobs[0];
  assert.equal(job.requests, 2);
  assert.equal(job.tokens, null);
  assert.equal(job.cost, null);
  assert.equal(job.verified, 1);
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM kb_embedding_dispatch").get().n,
    0,
  );
  assert.equal(
    f.db.prepare("SELECT estimated_tokens FROM kb_index_estimates").get()
      .estimated_tokens,
    inputTokens("fixture text"),
  );
  f.db.exec(
    "UPDATE kb_index_jobs SET owner=2147483647,status='Generating Embeddings',unknown_usage=0;INSERT INTO kb_embedding_dispatch SELECT id FROM kb_index_jobs",
  );
  await f.reopen();
  assert.equal(f.service.status().jobs[0].tokens, null);
  assert.equal(f.service.activeBatches().length, 0);
  await f.service.close();
  f.db.close();
});

test("retrieval reads only manifest-owned chunks of current approved, verified, source-matched batches", async () => {
  const f = setup(), batch = f.add("store", ["Cedar hours"]);
  const id = batch.chunks[0].chunk_id, read = () => f.service.retrievalChunk(id,name,model);
  assert.equal(read(), null);
  await f.service.verify(model);
  await f.start(batch);
  assert.deepEqual(read(), batch.chunks[0]);
  assert.equal(f.service.retrievalChunk(id,collections["Structure-based"],model), null);
  assert.equal(f.service.retrievalChunk(id,name,"text-embedding-ada-002"),null);
  for (const [table,change] of [
    ["knowledge_batches","active=0"],["knowledge_batches","status='Pending Approval'"],
    ["knowledge_batches","integrity='Failed'"],["knowledge_batches","source_hash='different'"],
    ["knowledge_documents","processing_status='Failed'"],["kb_index_jobs","status='Partially Indexed'"],
    ["kb_index_jobs","verified=0"],
  ]) {
    f.db.exec("SAVEPOINT change");
    f.db.exec("UPDATE "+table+" SET "+change);
    assert.equal(read(),null);
    f.db.exec("ROLLBACK TO change; RELEASE change");
  }
  f.db.exec("DELETE FROM kb_index_manifest");
  assert.equal(read(),null);
  await f.service.close();
  f.db.close();
});
