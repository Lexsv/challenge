import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DocumentProcessingPipeline } from "./document-processing-pipeline";
import { emptyIndex } from "./knowledge-document-state";
import type { DocumentRecord } from "./knowledge-ingestion";
const docs = Array.from(
  { length: 100 },
  (_, i) =>
    ({
      document_id: String(i),
      file_name: `document-${i}.txt`,
      file_type: "Text",
      processing_status: "Ready",
    }) as DocumentRecord,
);
describe("Processing Pipeline", () => {
  it("renders a paginated searchable collection without generating work", () => {
    const html = renderToStaticMarkup(
      <DocumentProcessingPipeline
        docs={docs}
        batches={[]}
        index={emptyIndex}
        busy={false}
        inspect={() => {}}
        generate={() => {}}
      />,
    );
    expect(html).toContain("Processing Pipeline");
    expect(html).toContain("100 pending documents");
    expect(html).toContain("document-0.txt");
    expect(html).not.toContain("document-99.txt");
    expect(html).toContain("Fixed Size");
    expect(html).toContain("Structure-based");
  });
});

it("excludes fully searchable documents while retaining partial and failed records", () => {
  const ready = {document_id:"ready",file_name:"ready.txt",file_type:"Text",processing_status:"Ready"} as DocumentRecord;
  const partial = {document_id:"partial",file_name:"partial.txt",file_type:"Text",processing_status:"Ready"} as DocumentRecord;
  const failed = {document_id:"failed",file_name:"failed.txt",file_type:"Text",processing_status:"Failed"} as DocumentRecord;
  const batches = ["Fixed Size", "Structure-based"].map((strategy,i)=>({document_id:"ready",batch_id:String(i),strategy,active:1,integrity:"Passed",status:"Approved"})) as import("./knowledge-chunk-config").ChunkBatch[];
  const index = {jobs:[],eligible:batches.map(b=>({document_id:b.document_id,batch_id:b.batch_id,strategy:b.strategy}))};
  const render = (list:DocumentRecord[]) => renderToStaticMarkup(<DocumentProcessingPipeline docs={list} batches={batches} index={index} busy={false} inspect={()=>{}} generate={()=>{}}/>);
  const html=render([ready,partial,failed]);
  expect(html).not.toContain("ready.txt");
  expect(html).toContain("partial.txt");
  expect(html).toContain("failed.txt");
  expect(html).toContain("2 pending documents");
  expect(render([ready])).toContain("All documents are ready for search.");
});
