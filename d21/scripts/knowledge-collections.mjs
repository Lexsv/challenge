import { collections, defaultEmbeddingModel } from "../src/embedding-config.ts";
import { selectModel } from "../server/knowledge-embeddings.mjs";
import { QdrantVectorStore } from "../server/knowledge-vector-store.mjs";
const store = QdrantVectorStore.configured();
for (const name of Object.values(collections))
  console.log(
    await store.collection(
      name,
      selectModel(defaultEmbeddingModel),
      process.argv.includes("--initialize"),
    ),
  );
