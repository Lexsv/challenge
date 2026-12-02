import type { Strategy } from "./knowledge-chunk-config.ts";
export const ragRoute = "/api/knowledge/answer";
type RetrievalRequest = {enabled:boolean;retrievalMode?:string|null};
export const isLexicalRequest = (request:RetrievalRequest) => request.enabled && request.retrievalMode === "lexical";
export const retrievalModeLabel = (request:RetrievalRequest) => !request.enabled ? "Without RAG" : isLexicalRequest(request) ? "Lexical Search" : "Vector Search";
export const bm25Label = (score:number|null|undefined) => typeof score === "number" && Number.isFinite(score) ? score.toPrecision(6) : "Unavailable";
export const ragConfig = {
  enabled: true,
  retrievalMode: "vector" as "vector" | "lexical",
  strategy: "Structure-based" as Strategy,
  topK: 5,
  threshold: null as number | null,
  maxTopK: 20,
  maxQuestionCharacters: 8000,
  maxOutputTokens: 768,
};
export interface RagQuestion {
  retrievalMode?: "vector" | "lexical";
  documentIds?: string[] | null;
  question: string;
  enabled: boolean;
  strategy: Strategy;
  topK: number;
  threshold: number | null;
  provider: string;
  model: string;
}
export interface RagSource {
  search_source?: "vector" | "lexical";
  bm25_score?: number;
  rank?: number;
  ref: string;
  chunk_id: string;
  document_id: string;
  batch_id: string;
  source: string;
  title: string;
  file_name: string;
  section: string | null;
  page_references: number[];
  text: string;
  score: number;
  chunking_strategy: Strategy;
}
export interface RagStats {
  retrievalMode?: "vector" | "lexical" | null;
  selectedDocuments?: {id:string;file_name:string}[]; selectedCount?:number; eligibleDocuments?:number|null; distinctSources?:number; selectionMode?:"off"|"all"|"selected"; topK?:number|null; threshold?:number|null;
  enabled: boolean;
  strategy: Strategy | null;
  provider: string;
  model: string;
  returnedModel: string | null;
  embeddingModel: string | null;
  collection: string | null;
  retrieved: number;
  embeddingTokens: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  embeddingMs: number | null;
  retrievalMs: number | null;
  llmMs: number | null;
  totalMs: number;
  embeddingCost: number | null;
  llmCost: number | null;
  totalCost: number | null;
}
export interface RagResult {
  historyWarning?: string;
  answer?: string;
  error?: string;
  insufficient?: boolean;
  detail?: string;
  sources: RagSource[];
  stats?: RagStats;
}
