import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";

// The repository's existing event tests execute component handlers with controlled
// hooks. Keep real React elements and the actual handlers; no DOM dependency.
const hooks = vi.hoisted(() => ({
  cells: [] as any[],
  cursor: 0,
  seed: { jobs: [], checks: {} } as any,
}));
vi.mock("react", async (original) => {
  const actual = await original<typeof import("react")>();
  return {
    ...actual,
    useEffect: () => {},
    useCallback: (fn: any) => fn,
    useState: (initial: any) => {
      const i = hooks.cursor++;
      if (!(i in hooks.cells))
        hooks.cells[i] =
          initial && typeof initial === "object" && "jobs" in initial
            ? structuredClone(hooks.seed)
            : typeof initial === "function"
              ? initial()
              : initial;
      return [
        hooks.cells[i],
        (value: any) => {
          hooks.cells[i] =
            typeof value === "function" ? value(hooks.cells[i]) : value;
        },
      ];
    },
    useRef: (initial: any) => {
      const i = hooks.cursor++;
      return hooks.cells[i] ?? (hooks.cells[i] = { current: initial });
    },
  };
});
vi.mock("./knowledge-api", () => ({ indexRequest: vi.fn() }));
import { isValidElement } from "react";
import { Button } from "@mui/material";
import { IndexPanel, IndexResults } from "./knowledge-index-panel";
import { indexRequest } from "./knowledge-api";
import { VectorButton } from "./knowledge-vector-inspector";
import type { StoredChunk } from "./knowledge-chunk-config";
import {
  defaultEmbeddingModel as model,
  collections,
} from "./embedding-config";

const request = vi.mocked(indexRequest);
const props = {
  docIds: ["selected-doc"],
  strategy: "Fixed Size" as const,
  batches: [],
  comparison: false,
};
function nodes(node: ReactNode): ReactElement<Record<string, any>>[] {
  if (Array.isArray(node)) return node.flatMap(nodes);
  return isValidElement<Record<string, any>>(node)
    ? [node, ...nodes(node.props.children)]
    : [];
}
function render(input = props) {
  hooks.cursor = 0;
  return nodes(IndexPanel(input));
}
function button(tree = render()) {
  return tree.find(
    (n) => n.type === Button && n.props.children === "Reconcile stored indexes",
  )!;
}
async function flush() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}
function deferred() {
  let resolve!: () => void, reject!: (e: Error) => void;
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
beforeEach(() => {
  hooks.cells = [];
  hooks.cursor = 0;
  hooks.seed = { jobs: [], checks: {} };
  request.mockReset();
  vi.stubGlobal("window", { confirm: vi.fn(() => true) });
  request.mockImplementation(async () => structuredClone(hooks.seed));
});
afterEach(() => vi.unstubAllGlobals());

it("cancels without sending a request", async () => {
  vi.mocked(window.confirm).mockReturnValue(false);
  button().props.onClick();
  await flush();
  expect(request).not.toHaveBeenCalled();
  expect(button().props.disabled).toBe(false);
});
it("confirms the selected scope, prevents duplicate clicks before rerender, and clears busy state", async () => {
  const gate = deferred();
  request.mockImplementation(async (path) =>
    path === "/reconcile" ? gate.promise : hooks.seed,
  );
  const clicked = button();
  clicked.props.onClick();
  clicked.props.onClick();
  await flush();
  expect(
    request.mock.calls.filter(([path]) => path === "/reconcile"),
  ).toHaveLength(1);
  expect(request).toHaveBeenCalledWith("/reconcile", {
    confirm: true,
    documents: ["selected-doc"],
    strategy: "Fixed Size",
  });
  expect(button().props.disabled).toBe(true);
  expect(button().props["aria-busy"]).toBe(true);
  gate.resolve();
  await flush();
  expect(button().props.disabled).toBe(false);
  expect(button().props["aria-busy"]).toBe(false);
});
it("comparison confirmation includes selected documents and both strategies", async () => {
  button(render({ ...props, comparison: true })).props.onClick();
  await flush();
  expect(request).toHaveBeenCalledWith("/reconcile", {
    confirm: true,
    documents: ["selected-doc"],
  });
});
it("refreshes a failed operation into its persisted partial state without changing selection or unrelated jobs", async () => {
  const selected = {
    id: "job",
    document_id: "selected-doc",
    strategy: "Fixed Size",
    model,
    collection: collections["Fixed Size"],
    status: "Partially Indexed",
    expected: 2,
    verified: 1,
    error: "Cleanup pending",
    busy: false,
  };
  const unrelated = {
    ...selected,
    id: "unrelated-job",
    document_id: "unrelated-doc",
    strategy: "Structure-based",
    status: "Indexed",
    verified: 2,
    error: null,
  };
  hooks.seed = {
    jobs: [
      { ...selected, status: "Indexed", verified: 2, error: null },
      unrelated,
    ],
    checks: {},
  };
  request.mockImplementation(async (path) => {
    if (path === "/reconcile") throw Error("Qdrant unavailable");
    return { jobs: [selected, unrelated], checks: {} };
  });
  const selection = structuredClone(props);
  button().props.onClick();
  await flush();
  expect(request.mock.calls.map(([path]) => path)).toEqual([
    "/reconcile",
    undefined,
  ]);
  const tree = render(),
    results = tree.find((n) => n.type === IndexResults)!;
  expect(results.props.jobs).toEqual([selected]);
  expect(props).toEqual(selection);
  expect(
    hooks.cells.some((c) =>
      c?.jobs?.some(
        (j: any) => j.id === "unrelated-job" && j.status === "Indexed",
      ),
    ),
  ).toBe(true);
  expect(tree.some((n) => n.props.children === "Qdrant unavailable")).toBe(
    true,
  );
  expect(button(tree).props.disabled).toBe(false);
});

it("requires separate confirmation to repair an invalid embedding and uses the chunk/model scope", async () => {
  const chunk = {
    chunk_id: "chunk",
    batch_id: "batch",
    document_id: "selected-doc",
    file_name: "synthetic.txt",
    chunk_index: 0,
  } as StoredChunk;
  const invalid = {
    status: "invalid",
    model,
    dimensions: 1536,
    estimatedTokens: 2,
    estimatedCost: 0.000001,
  };
  const onUpdate = vi.fn();
  request.mockImplementation(async (path) =>
    path === "/inspect-embeddings"
      ? { chunk: invalid }
      : path === "/batch-embedding-status"
        ? { job: null }
        : { status: "available", vector: [1], model },
  );
  const vectorTree = () => {
    hooks.cursor = 0;
    return nodes(VectorButton({ chunk, model, onUpdate }));
  };
  vectorTree()
    .find((n) => n.type === Button && n.props.children === "Vector")!
    .props.onClick();
  await flush();
  vi.mocked(window.confirm).mockReturnValue(false);
  vectorTree()
    .find(
      (n) =>
        n.type === Button && n.props.children === "Repair invalid embedding",
    )!
    .props.onClick();
  await flush();
  expect(
    request.mock.calls.some(([path]) => path === "/repair-embedding"),
  ).toBe(false);
  vi.mocked(window.confirm).mockReturnValue(true);
  vectorTree()
    .find(
      (n) =>
        n.type === Button && n.props.children === "Repair invalid embedding",
    )!
    .props.onClick();
  await flush();
  expect(request).toHaveBeenCalledWith("/repair-embedding", {
    batch: "batch",
    chunk: "chunk",
    model,
    confirm: true,
  });
  expect(onUpdate).toHaveBeenLastCalledWith(
    expect.objectContaining({ status: "available" }),
  );
});
