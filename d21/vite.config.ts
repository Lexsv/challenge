import {ragRoute} from "./src/knowledge-rag-config.ts";
import {indexRoute} from "./src/embedding-config.ts";
import { chunkRoute } from "./src/knowledge-chunk-config.ts";
import { appConfig, localServer } from "./src/app-config.ts";
import { ingestionConfig } from "./src/knowledge-ingestion.ts";
import { aiConfigurationRoute } from "./src/ai-configuration-contract.ts";
import { defineConfig } from "vite";

// Provider routes use a fixed upstream; session metadata stays on the loopback backend.
export default defineConfig({
  cacheDir: ".vite",
  plugins: [{
    name: "challenge-page-title",
    transformIndexHtml: (html) => ({
      html: html.replace("__CHALLENGE_TITLE__", appConfig.displayTitle),
      tags: [{ tag: "meta", attrs: { name: "application-name", content: appConfig.name }, injectTo: "head" }],
    }),
  }],
  server: {
    host: localServer.host,
    port: localServer.uiPort,
    strictPort: true,
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/data/**", "**/*.sqlite*", "**/day29-results.json", "**/day29-report.md"] },
    proxy: {
      "^/__d5_opencode_console/(chat/completions|responses|models)$": {
        target: "https://opencode.ai",
        changeOrigin: true,
        rewrite: (path) => path === "/__d5_opencode_console/models" ? "/inference/v1/models" : path.replace(/^\/__d5_opencode_console\//, "/inference/openai/v1/"),
      },
      "/api/providers": { target: localServer.apiOrigin },
      "/api/experiments": { target: localServer.apiOrigin },
      [aiConfigurationRoute]: { target: localServer.apiOrigin },
      "/api/credentials": { target: localServer.apiOrigin },
      [ragRoute]: { target: localServer.apiOrigin },
      "/api/knowledge/query-history": { target: localServer.apiOrigin },
      "/api/knowledge/explorer": { target: localServer.apiOrigin },
      "/api/knowledge/chunk-approval": { target: localServer.apiOrigin },
      [indexRoute]: { target: localServer.apiOrigin },
      [chunkRoute]: { target: localServer.apiOrigin },
      [ingestionConfig.route]: { target: localServer.apiOrigin },
      "/api/users": { target: localServer.apiOrigin },
      "/api/worker-templates": { target: localServer.apiOrigin },
      "/api/worker-sessions": { target: localServer.apiOrigin },
      "/api/week4/sessions": { target: localServer.apiOrigin },
      "/api/week3/sessions": { target: localServer.apiOrigin },
      "/api/sessions": { target: localServer.apiOrigin },
      "/api/scheduler": { target: localServer.apiOrigin },
      "/api/notifications": { target: localServer.apiOrigin },
      "/api/mcp-connections": { target: localServer.apiOrigin },
      "/api/functions": { target: localServer.apiOrigin },
    },
  },
});
