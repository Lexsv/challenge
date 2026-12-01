import { validateIntegrity, sha } from "./knowledge-chunk-integrity.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp, rm, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { createSessionServer } from "./sessions.mjs";
import { createKnowledgeDocuments } from "./knowledge-documents.mjs";
import { createChunkStore } from "./knowledge-chunk-store.mjs";
import { generateBatch } from "./knowledge-chunk-worker.mjs";
import { inspectStructure } from "./knowledge-quality.mjs";
import { sentenceEnds } from "./knowledge-boundaries.mjs";
import {
  defaults,
  strategies,
  settingsIssue,
  chunkRoute,
} from "../src/knowledge-chunk-config.ts";
import { ingestionConfig } from "../src/knowledge-ingestion.ts";
import { normalizeDocument } from "./knowledge-extraction.mjs";
import { compareBatches } from "../src/knowledge-comparison-data.ts";
const source = (text, type = "Text", name = "sample.txt") => ({
  document_id: "fixture",
  file_type: type,
  file_name: name,
  title: name,
  normalized_text: text,
  source: "Local upload",
  structure: normalizeDocument(text, type).structure,
});
const run = (doc, strategy, settings = {}) =>
  generateBatch(doc, {
    strategy,
    settings: { ...defaults[strategy], ...settings },
    batch_id: "test",
    created_at: "2026-01-01T00:00:00Z",
  });
async function fixture(t, runner) {
  const dir = await mkdtemp(join(tmpdir(), "day21-chunk-test-"));
  const path = join(dir, "kb.sqlite");
  let db, documents, batches;
  function open() {
    db = new DatabaseSync(path);
    documents = createKnowledgeDocuments(db, join(dir, "originals"));
    batches = createChunkStore(db, documents, runner);
  }
  async function close() {
    await batches.close();
    await documents.close();
    db.close();
  }
  open();
  t.after(async () => {
    await close();
    await rm(dir, { recursive: true, force: true });
  });
  async function add(name, bytes) {
    const { document_id: id } = documents.add(name, Buffer.from(bytes));
    for (let i = 0; i < 500; i++) {
      if (documents.metadata(id).processing_status === "Ready") return id;
      await new Promise((r) => setTimeout(r, 10));
    }
    throw Error("Ingestion timed out");
  }
  return {
    get db() {
      return db;
    },
    get store() {
      return batches;
    },
    get documents() {
      return documents;
    },
    add,
    async reopen() {
      await close();
      open();
    },
  };
}
test("exact fixed windows, Unicode offsets, coverage, defaults and settings", async () => {
  const doc = source("🌿é日本".repeat(250));
  for (const strategy of strategies) {
    assert.equal(defaults[strategy].size, 500);
    assert.equal(defaults[strategy].overlap, 75);
    assert.equal(defaults[strategy].maxInput, ingestionConfig.maxCharacters);
    for (const change of [
      { size: 0 },
      { overlap: -1 },
      { size: 9, overlap: 9 },
      { maxInput: 20 },
      { maxInput: ingestionConfig.maxCharacters + 1 },
      { size: 1.5 },
      { separators: "unrecognized" },
    ])
      assert.ok(settingsIssue({ ...defaults[strategy], ...change }, strategy));
    for (const size of [300, 500, 1000]) {
      const a = await run(doc, strategy, { size }),
        b = await run(doc, strategy, { size });
      assert.equal(a.integrity, "Passed");
      assert.deepEqual(
        a.chunks.map((c) => c.text),
        b.chunks.map((c) => c.text),
      );
      const chars = Array.from(doc.normalized_text);
      for (const [i, c] of a.chunks.entries()) {
        assert.equal(
          c.text,
          chars.slice(c.start_offset, c.end_offset).join(""),
        );
        assert.equal(c.character_count, Array.from(c.text).length);
        if (strategy === "Fixed Size" && i) assert.equal(c.actual_overlap, 75);
      }
      const changed = structuredClone(a.chunks);
      changed[0].text += "!";
      assert.throws(
        () =>
          validateIntegrity(chars, changed, { size, overlap: 75 }, strategy),
        /Integrity/,
      );
    }
  }
});
test("recursive separators retain punctuation, spaces, syntax, Unicode and original order", async () => {
  const message =
    "Dr. Ivers noted 3.14 units at https://example.org/file.ts. Next? Yes!";
  assert.deepEqual(
    sentenceEnds(message).map((i) => message[i - 1]),
    [".", "?", "!"],
  );
  const doc = source(
    "   \n# 開店\n\n| A | B |\n| --- | --- |\n| 一 | 二 |\n\n- parent\n  - item\n\n~~~ts\nfunction open() {\n   return 2;\n}\n~~~\n\n" +
      message.repeat(3) +
      "  \n",
    "Markdown",
    "notes.md",
  );
  for (const size of [1, 20, 57, 300])
    for (const separators of [
      "Document-aware",
      "Paragraphs and sentences",
      "Words and characters",
    ]) {
      const res = await run(doc, "Structure-based", {
        size,
        overlap: Math.min(5, size - 1),
        separators,
      });
      assert.equal(res.integrity, "Passed");
      assert.ok(res.chunks.every((c) => c.character_count <= size));
    }
});
test("quality evidence distinguishes rules, exact boundary positions, unknowns and shared cuts", async () => {
  const doc = source(
    "# Branch\n\nIntroductory passage with a deliberately long sentence and companion clause.\n\n| Code | Units |\n| --- | --- |\n| Test | 120 |\n\nFollow this list:\n- Open case\n  - Check case\n- Close case\n\n~~~ts\nfunction start() {\n  return true;\n}\n~~~\n",
    "Markdown",
    "branch.md",
  );
  const res = await run(doc, "Fixed Size", { size: 9, overlap: 0 });
  const warnings = res.chunks.flatMap((c) => [...c.structural, ...c.context]);
  for (const k of [
    "Broken sentences",
    "Broken paragraphs",
    "Broken code blocks",
    "Broken tables",
    "Broken lists",
    "Missing heading context",
    "Missing table header",
    "Missing list introduction",
    "Partial sentence",
    "Missing enclosing code context",
  ])
    assert.ok(
      warnings.some((w) => w.category === k),
      k,
    );
  assert.ok(
    warnings.some(
      (w) => w.category === "Broken tables" && w.confidence === "confirmed",
    ),
  );
  assert.equal(
    res.summary.metrics["Broken tables"],
    new Set(
      warnings
        .filter((w) => w.category === "Broken tables")
        .map((w) => w.position),
    ).size,
  );
  assert.ok(!("Broken functions" in res.summary.metrics));
  assert.ok(warnings.every((w) => w.chunk_id && Number.isInteger(w.position)));
  const code = await run(
    source(
      "class Branch {\n  public int calculate(int units) {\n    return units + 2;\n  }\n}\n",
      "Source code",
      "Branch.java",
    ),
    "Fixed Size",
    { size: 12, overlap: 3 },
  );
  assert.ok(code.summary.metrics["Broken functions"] > 0);
  assert.ok(code.summary.metrics["Missing function signature"] > 0);
  assert.deepEqual(
    inspectStructure(source("x", "Source code", "x.sql")).supported,
    [],
  );
});
test("real SQLite batches, duplicate scopes, retry, atomic replacement, approval, recovery and cascade", async (t) => {
  const f = await fixture(t),
    same = "abcdefgh",
    a = await f.add("a.txt", same + same + "x"),
    b = await f.add("b.txt", same + "other");
  const cfg = { ...defaults["Fixed Size"], size: 8, overlap: 0 };
  const first = f.store.generate(a, "Fixed Size", cfg).batch_id;
  assert.throws(() => f.store.generate(a, "Fixed Size", cfg), /in progress/);
  assert.throws(() => f.store.approve(first), /pending batch/);
  await f.store.idle();
  assert.equal(
    f.store.read(first).chunks.filter((c) => c.duplicate_group).length,
    2,
  );
  f.store.approve(first);
  assert.equal(f.store.approvedBatch(first).chunks.length, 3);
  const alternate = f.store.generate(a, "Structure-based", {
    ...defaults["Structure-based"],
    size: 8,
    overlap: 0,
  }).batch_id;
  await f.store.idle();
  const cross = f.store.generate(b, "Fixed Size", cfg).batch_id;
  await f.store.idle();
  assert.ok(f.store.read(cross).chunks[0].duplicate_group);
  const repeated = await f.add("overlap.txt", "xxxxx");
  const overlapping = f.store.generate(repeated, "Fixed Size", {
    ...cfg,
    size: 4,
    overlap: 3,
  }).batch_id;
  await f.store.idle();
  assert.ok(f.store.read(overlapping).chunks.every((c) => !c.duplicate_group));
  const separate = f.store.generate(b, "Structure-based", {
    ...defaults["Structure-based"],
    size: 50,
    overlap: 1,
  }).batch_id;
  await f.store.idle();
  assert.equal(f.store.read(separate).chunks[0].duplicate_group, null);
  const failure = f.store.generate(a, "Fixed Size", {
    ...cfg,
    maxInput: 8,
  }).batch_id;
  await f.store.idle();
  assert.equal(
    f.store.list().find((x) => x.batch_id === failure).status,
    "Failed",
  );
  assert.equal(
    f.store.approvedBatch(first).source_hash,
    sha(same + same + "x"),
  );
  f.db.exec(
    "CREATE TRIGGER kb_write_failure BEFORE INSERT ON knowledge_chunks BEGIN SELECT RAISE(ABORT,'synthetic storage failure'); END",
  );
  const storageFailure = f.store.generate(a, "Fixed Size", cfg).batch_id;
  await f.store.idle();
  assert.equal(
    f.store.list().find((x) => x.batch_id === storageFailure).status,
    "Failed",
  );
  assert.equal(f.store.approvedBatch(first).chunks.length, 3);
  f.db.exec("DROP TRIGGER kb_write_failure");
  const replacement = f.store.generate(a, "Fixed Size", {
    ...cfg,
    size: 10,
  }).batch_id;
  await f.store.idle();
  assert.throws(() => f.store.approvedBatch(first));
  assert.throws(() => f.store.approve(first));
  assert.throws(() => f.store.approvedBatch(replacement));
  assert.equal(f.store.read(alternate).chunks.length, 3);
  assert.equal(f.store.read(cross).chunks[0].duplicate_group, null);
  f.store.approve(replacement);
  await f.reopen();
  assert.equal(f.store.approvedBatch(replacement).settings.size, 10);
  // Simulate an abandoned worker while the usable result remains published.
  f.db
    .prepare(
      "INSERT INTO knowledge_batches(batch_id,document_id,strategy,settings,status,created_at,source_hash,owner) VALUES('abandoned',?,'Fixed Size','{}','Analyzing','now','hash',2147483647)",
    )
    .run(a);
  await f.reopen();
  assert.match(
    f.store.list().find((x) => x.batch_id === "abandoned").error,
    /interrupted/,
  );
  f.documents.remove(a);
  assert.equal(f.store.list().filter((x) => x.document_id === a).length, 0);
  assert.deepEqual(f.db.prepare("PRAGMA foreign_key_check").all(), []);
});
test("integrity-invalid results stay unpublished and cannot be approved", async (t) => {
  const f = await fixture(t, async (doc, b, progress) => ({
    ...(await generateBatch(doc, b, progress)),
    integrity: "Failed",
  }));
  const id = await f.add("sample.txt", "Field manual.");
  const b = f.store.generate(id, "Fixed Size", defaults["Fixed Size"]).batch_id;
  await f.store.idle();
  const row = f.store.list()[0];
  assert.equal(row.status, "Failed");
  assert.equal(row.integrity, "Failed");
  assert.equal(row.active, 0);
  assert.throws(() => f.store.approve(b));
  assert.throws(() => f.store.approvedBatch(b));
  assert.throws(() => f.store.read(b));
});
test("both strategies process the same nine Phase 3 originals at 300, 500 and 1000 characters", async (t) => {
  const f = await fixture(t),
    folder = new URL("../examples/knowledge-base/positive/", import.meta.url);
  const files = await readdir(folder),
    ids = [];
  for (const name of files)
    ids.push(await f.add(name, await readFile(new URL(name, folder))));
  for (const size of [300, 1000, 500]) {
    for (const id of ids)
      for (const strategy of strategies)
        f.store.generate(id, strategy, { ...defaults[strategy], size });
    await f.store.idle();
    const rows = f.store.list();
    assert.equal(rows.length, 18);
    assert.ok(rows.every((b) => b.active && b.integrity === "Passed"));
    const comparison = compareBatches(rows);
    assert.equal(comparison.mismatchedSources, false);
    assert.equal(comparison.differentSettings, false);
    for (const s of comparison.summaries)
      assert.ok(s.count >= 9 && s.max <= size);
    const pdf = rows.find((x) => x.file_name.endsWith(".pdf"));
    assert.equal(f.store.read(pdf.batch_id).chunks[0].page_references[0], 1);
  }
});
test("chunk HTTP routes enforce local access, method, readiness and real persisted results", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "day21-chunk-http-")),
    app = createSessionServer(join(dir, "sessions.sqlite"));
  app.listen(0, "127.0.0.1");
  await once(app, "listening");
  t.after(async () => {
    const done = once(app, "close");
    app.close();
    await done;
    await rm(dir, { recursive: true, force: true });
  });
  const host = "http://127.0.0.1:" + app.address().port,
    h = { "X-Day18-UI": "knowledge" },
    get = (path, opts = {}) =>
      fetch(host + path, { ...opts, headers: { ...h, ...opts.headers } }),
    post = (path, data) =>
      get(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
  assert.equal((await fetch(host + chunkRoute)).status, 403);
  assert.equal(
    (await get(chunkRoute, { headers: { origin: "https://other.invalid" } }))
      .status,
    403,
  );
  assert.deepEqual(await (await get(chunkRoute)).json(), []);
  assert.equal(
    (
      await post(chunkRoute, {
        document_id: "missing",
        strategy: "Fixed Size",
        settings: defaults["Fixed Size"],
      })
    ).status,
    409,
  );
  const doc = await (
    await get(ingestionConfig.route, {
      method: "POST",
      headers: {
        "content-type": "application/octet-stream",
        "x-document-name": "notes.txt",
      },
      body: "Northline desk notes.",
    })
  ).json();
  for (let i = 0; i < 100; i++) {
    if (
      (await (await get(ingestionConfig.route + "/" + doc.document_id)).json())
        .processing_status === "Ready"
    )
      break;
    await new Promise((r) => setTimeout(r, 10));
  }
  const res = await post(chunkRoute, {
    document_id: doc.document_id,
    strategy: "Fixed Size",
    settings: defaults["Fixed Size"],
  });
  assert.equal(res.status, 202);
  const { batch_id } = await res.json();
  for (let i = 0; i < 500; i++) {
    if ((await (await get(chunkRoute)).json())[0]?.active) break;
    await new Promise((r) => setTimeout(r, 10));
  }
  assert.equal(
    (await (await get(chunkRoute + "/" + batch_id)).json()).chunks[0].text,
    "Northline desk notes.",
  );
  assert.equal(
    (await post(chunkRoute + "/" + batch_id + "/approve", {})).status,
    200,
  );
  assert.equal(
    (await get(chunkRoute + "/" + batch_id + "?page=-1")).status,
    400,
  );
});

test("a newly ingested document becomes searchable independently after each verified index in the same running services", async t=>{
  const {createIndexService}=await import("./knowledge-index.mjs");
  const {RetrievalService}=await import("./knowledge-retrieval.mjs");
  const {defaultEmbeddingModel:model}=await import("../src/embedding-config.ts");
  const f=await fixture(t);
  const points=new Map(),vector=()=>Array(1536).fill(.01);
  const provider={verify:async()=>({model}),embedBatch:async(p,ss)=>({vectors:ss.map(vector),tokens:ss.length,durationMs:1}),embedOne:async()=>({vectors:[vector()],tokens:1,model})};
  const store={collection:async()=>{},get:async(n,ids)=>ids.map(i=>points.get(i)).filter(Boolean),put:async(n,ps)=>ps.forEach(p=>points.set(p.id,p)),verify:async(n,ps)=>ps.forEach(p=>assert.deepEqual(points.get(p.id).payload,p.payload)),
    search:async(n,v,batches,k,th,docs)=>[...points.values()].filter(p=>batches.includes(p.payload.batch_id)&&docs.includes(p.payload.document_id)).slice(0,k).map(p=>({id:p.id,score:.7}))};
  const index=createIndexService(f.db,f.store,provider,()=>store),retrieval=new RetrievalService(index,provider,()=>store);
  const q={question:"Return period?",strategy:strategies[1],topK:5,threshold:null};
  assert.deepEqual(await retrieval.retrieve(q,{}),[]);
  const id=await f.add("new-directory.txt","The counter accepts returns within 21 days with a receipt.");
  await index.verify(model);
  for(const s of strategies){
    const b=f.store.generate(id,s,defaults[s],true);
    const concurrent=f.store.generate(id,s,defaults[s],true);
    assert.equal(concurrent.batch_id,b.batch_id);await f.store.idle();
    assert.equal(f.store.list().find(row=>row.batch_id===b.batch_id).status,"Pending Approval");
    assert.deepEqual(await retrieval.retrieve({...q,strategy:s},{}),[]);
    f.store.approve(b.batch_id);
    await assert.rejects(retrieval.retrieve({...q,strategy:s,documentIds:[id]},{}),/eligible/);
    const quote=await index.quote(s,[b.batch_id],model);index.confirm(quote.ticket);await index.idle();
    const stats={};const hits=await retrieval.retrieve({...q,strategy:s,documentIds:[id]},stats);
    assert.equal(hits.length,1);assert.equal(hits[0].document_id,id);assert.equal(stats.selectedCount,1);assert.equal(stats.selectedDocuments[0].file_name,"new-directory.txt");
    assert.equal(f.store.generate(id,s,defaults[s],true).batch_id,b.batch_id);
    assert.equal(f.store.list().find(row=>row.batch_id===b.batch_id).status,"Approved");
    assert.equal(index.activeBatches().some(a=>a.batch_id===b.batch_id),true);
  }
  await index.close();
});
