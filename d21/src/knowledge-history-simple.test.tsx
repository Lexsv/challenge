import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HistoryTable, executionNumber, historyPageUrl, type HistoryRecord } from "./knowledge-history-simple";

const record: HistoryRecord = {id:"one",started_at:1700000000000,status:"completed",request:{question:"A long question",enabled:true},result:{answer:"First paragraph\n\n**Bold answer**"}};
describe("compact query history",()=>{
  it("renders four columns, single-line truncation and independent accessible RAG states",()=>{
    const other:HistoryRecord={...record,id:"two",request:{question:"Direct question",enabled:false}};
    const html=renderToStaticMarkup(<HistoryTable rows={[record,other]} offset={20} expanded={null} onToggle={()=>{}}/>);
    const head=html.match(/<thead[\s\S]*?<\/thead>/)?.[0]??"";
    expect((head.match(/<th\b/g)??[]).length).toBe(4);
    for(const label of ["Number","Question","Answer","RAG"])expect(head).toContain(label);
    expect(html).toContain("RAG enabled");expect(html).toContain("RAG disabled");
    expect(html).toContain("Toggle answer for request 21");expect(html).toContain("text-overflow:ellipsis");
    expect(html).toContain("background-color:transparent");
    expect(html).toContain("visibility:hidden");
    expect(html).not.toContain("Request details");
  });
  it("renders the complete markdown answer only for the expanded row",()=>{
    const html=renderToStaticMarkup(<HistoryTable rows={[record]} offset={0} expanded="one" onToggle={vi.fn()}/>);
    expect(html).toContain('aria-expanded="true"');expect(html).toContain("First paragraph");expect(html).toContain("<strong>Bold answer</strong>");
    expect((html.match(/<tr\b/g)??[]).length).toBe(2);
    expect(html).not.toContain('colspan="4"');
  });
  it("uses bounded chronological pagination",()=>{expect(executionNumber(20,0)).toBe(21);expect(historyPageUrl(20)).toContain("offset=20&sort=timestamp&direction=asc");});
});
