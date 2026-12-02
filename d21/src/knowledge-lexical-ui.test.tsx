import { beforeEach, afterEach, it, expect, vi } from "vitest";
import type { ReactNode, ReactElement } from "react";
const hooks = vi.hoisted(() => ({ cells: [] as any[], cursor: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: any) => {
    const i = hooks.cursor++;
    if (!(i in hooks.cells))
      hooks.cells[i] = typeof initial === "function" ? initial() : initial;
    return [
      hooks.cells[i],
      (value: any) => {
        hooks.cells[i] =
          typeof value === "function" ? value(hooks.cells[i]) : value;
      },
    ];
  },
  useRef: (value: any) => {
    const i = hooks.cursor++;
    return hooks.cells[i] ?? (hooks.cells[i] = { current: value });
  },
  useMemo: (fn: any) => fn(),
}));
vi.mock("./knowledge-api", () => ({ answerRequest: vi.fn() }));
import { isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KnowledgeAnswer, AnswerContent } from "./knowledge-base-answer";
import { DocumentPicker } from "./knowledge-document-picker";
import { answerRequest } from "./knowledge-api";
import { createProviderRegistry } from "./provider-registry";
import type { DocumentRecord } from "./knowledge-ingestion";
import type { ChunkBatch } from "./knowledge-chunk-config";
import type { RagSource } from "./knowledge-rag-config";

const doc = {
  document_id: "doc",
  file_name: "synthetic.txt",
  file_type: "Text",
  processing_status: "Ready",
} as DocumentRecord;
const batch = {
  document_id: "doc",
  batch_id: "batch",
  strategy: "Structure-based",
  active: 1,
  integrity: "Passed",
  status: "Approved",
} as ChunkBatch;
const props = {
  docs: [doc],
  batches: [batch],
  registry: createProviderRegistry(),
  defaultModel: "gpt-5.6-luna",
};
const request = vi.mocked(answerRequest);
function nodes(node: ReactNode): ReactElement<Record<string, any>>[] {
  return Array.isArray(node)
    ? node.flatMap(nodes)
    : isValidElement<Record<string, any>>(node)
      ? [node, ...nodes(node.props.children)]
      : [];
}
function render() {
  hooks.cursor = 0;
  return nodes(KnowledgeAnswer(props));
}
function field(label: string) {
  return render().find((n) => n.props.label === label)!;
}
function ask() {
  return render().find((n) => n.props.children === "Ask")!;
}
async function flush() {
  for (let i = 0; i < 15; i++) await Promise.resolve();
}
beforeEach(() => {
  hooks.cells = [];
  hooks.cursor = 0;
  request.mockReset();
  request.mockResolvedValue({ answer: "mock", sources: [] });
});
afterEach(() => vi.restoreAllMocks());

it("defaults to Vector Search with existing similarity controls and vector eligibility", () => {
  expect(field("Retrieval mode").props.value).toBe("vector");
  expect(field("Top K").props.value).toBe("5");
  expect(field("Enable Similarity Threshold")).toBeDefined();
  expect(ask().props.disabled).toBe(true); // no indexed vectors
});

it("lexical mode enables approved unembedded documents, hides similarity settings and sends its own Top K", async () => {
  field("Enable Similarity Threshold").props.control.props.onChange(null, true);
  field("Retrieval mode").props.onChange({ target: { value: "lexical" } });
  expect(field("Enable Similarity Threshold")).toBeUndefined();
  expect(field("Lexical Top K").props.value).toBe("5");
  expect(ask().props.disabled).toBe(false);
  field("Lexical Top K").props.onChange({ target: { value: "2" } });
  field("Your question").props.onChange({ target: { value: "get_user" } });
  const picker = render().find((n) => n.type === DocumentPicker)!;
  expect(picker.props.retrievalMode).toBe("lexical");
  picker.props.change(["doc"]);
  ask().props.onClick();
  await flush();
  expect(request).toHaveBeenCalledWith(
    expect.objectContaining({
      question: "get_user",
      retrievalMode: "lexical",
      topK: 2,
      threshold: null,
      documentIds: ["doc"],
    }),
  );
  field("Retrieval mode").props.onChange({ target: { value: "vector" } });
  expect(field("Top K").props.value).toBe("5");
  expect(field("Enable Similarity Threshold").props.control.props.checked).toBe(
    true,
  );
});

it("validates lexical Top K, blocks an empty scope and prevents duplicate submissions while busy", async () => {
  field("Retrieval mode").props.onChange({ target: { value: "lexical" } });
  field("Lexical Top K").props.onChange({ target: { value: "0" } });
  expect(ask().props.disabled).toBe(true);
  field("Lexical Top K").props.onChange({ target: { value: "3" } });
  const picker = render().find((n) => n.type === DocumentPicker)!;
  picker.props.change([]);
  expect(ask().props.disabled).toBe(true);
  picker.props.change(["doc"]);
  field("Your question").props.onChange({ target: { value: "ERR_CACHE-409" } });
  let resolve!: (v: any) => void;
  request.mockImplementation(() => new Promise((yes) => (resolve = yes)));
  const button = ask();
  button.props.onClick();
  button.props.onClick();
  await flush();
  expect(request).toHaveBeenCalledTimes(1);
  expect(ask().props.disabled).toBe(true);
  resolve({ sources: [] });
  await flush();
  expect(ask().props.disabled).toBe(false);
});

it("document picker uses lexical batch availability independently of vector jobs and strategy", () => {
  hooks.cursor = 0;
  const tree = nodes(
    DocumentPicker({
      docs: [doc],
      batches: [batch],
      index: { jobs: [], eligible: [] },
      strategy: "Structure-based",
      retrievalMode: "lexical",
      selection: null,
      change: vi.fn(),
      disabled: false,
    }),
  );
  const picker = tree.find((n) => Array.isArray(n.props.options))!;
  expect(picker.props.value).toEqual([doc]);
  expect(picker.props.getOptionDisabled(doc)).toBe(false);
  hooks.cursor = 0;
  const wrong = nodes(
    DocumentPicker({
      docs: [doc],
      batches: [batch],
      index: { jobs: [], eligible: [] },
      strategy: "Fixed Size",
      retrievalMode: "lexical",
      selection: null,
      change: vi.fn(),
      disabled: false,
    }),
  );
  expect(
    wrong
      .find((n) => Array.isArray(n.props.options))!
      .props.getOptionDisabled(doc),
  ).toBe(true);
});

it("renders lexical source, rank and BM25 precision without a cosine label; vector results retain cosine", () => {
  const source = {
    ref: "S1",
    chunk_id: "c",
    document_id: "doc",
    batch_id: "b",
    file_name: "synthetic.txt",
    title: "Test",
    source: "synthetic.txt",
    section: null,
    page_references: [],
    text: "get_user",
    chunking_strategy: "Fixed Size",
    score: -0.000001,
    rank: 1,
    search_source: "lexical",
  } as RagSource;
  const html = renderToStaticMarkup(
    <AnswerContent busy={false} result={{ sources: [source] }} />,
  );
  expect(html).toContain("Lexical · rank 1 · BM25 -0.00000100000");
  expect(html).toContain("lower scores are better");
  expect(html).not.toContain("Ranked by Cosine");
  expect(
    renderToStaticMarkup(
      <AnswerContent
        busy={false}
        result={{
          sources: [{ ...source, search_source: "vector", score: 0.8 }],
        }}
      />,
    ),
  ).toContain("Ranked by Cosine similarity");
});
