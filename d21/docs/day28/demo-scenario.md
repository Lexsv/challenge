# Day 28 owner demonstration

Open [the running application](http://127.0.0.1:5185/). Use **AI Configuration** to confirm Manager Chat and Knowledge Answer are assigned to **Ollama / qwen3:8b** and Embeddings to **Ollama / embeddinggemma-2:440m**. Keep the existing assignments. The Northline fixture is `northline-manufacturing.md`, with its approved **Fixed Size** chunk already indexed in the 768-dimensional Qdrant collection. Open **Labs → Chat** for Conversations and Q&A. Use new General conversations for the live demonstration.

## 1. Stream Markdown and switch conversations

In **Conversations**, create and name two General sessions **Demo A** and **Demo B**. Leave **Enable RAG** off and leave restrictions and MCP connections empty for both. In A, send:

> Start with the Markdown heading ## ORCHID-A. Write a two-column Markdown table for six fruits, then a fenced text code block with a long single line. Write 140–200 words. Do not call tools.

While A is active, open B and send:

> Start with the Markdown heading ## COBALT-B. Write 50 short numbered observations about a fictional garden. Do not call tools.

Switch A → B → A. Point out the independent activity markers. When generation begins, eligible answer text appears incrementally and Markdown formatting builds as the text arrives. The current Ollama host may run one generation at a time. The app can show progress while it prepares a turn, and the native queue position is unavailable.

Use **Stop generation** on B while B is active. The provisional B response should clear and its prompt should return to the composer. A can complete independently. Reload once the remaining run has settled and show that completed history reopens. If B completed before Stop, its completed result is authoritative. Start a separate B turn with a longer prompt and press Stop earlier.

## 2. Show authorized memory and a built-in tool

In a new General conversation, send:

> Remember for this conversation: the rehearsal location is Maple Hall. Reply OK.

Check that **Session Memory** contains the fact before asking:

> What is the rehearsal location? Use the Tax Calculator to calculate 5% tax on 200. Give only the location and the tax amount.

Expect **Maple Hall** and **10** if the model produces a proposal that passes memory validation. The live benchmark verified this sequence with application model `gpt-5.6-luna`. If the local model produces a rejected proposal, show the already-saved Luna QA conversation instead of pretending the write succeeded. OpenAI inference during a new recording requires the owner's own budget decision.

The tool timeline should record `builtin.tax_calculator`, 200, 5%, and a tax amount of 10. Show only synthetic data and user-visible execution summaries.

## 3. Ground an answer in the existing vector index

Open **Labs → Chat → Q&A**, enable RAG, choose **Vector**, select **Fixed Size**, set Top K to 5, disable query analysis, and select only `northline-manufacturing.md`.

> How many people work in the Northline Manufacturing Painting department? Cite the exact source line.

Expect **8 employees**, a citation to the Northline chunk, and the source line **“- Painting: 8 employees.”** Open the citation. Grounded generation may display progress before it publishes the validated answer. Open execution details to show embedding tokens, answer tokens, search latency, and model identity.

## 4. Compare and close

Open the [benchmark report](llm-benchmark-report.md). Compare the same question, quality score, time to first visible answer, and total duration across the evaluated models. Show the source receipts for one completed case and how missing cancellation usage is presented. Local calls have zero provider API fees. Hardware and electricity costs were unmeasured. Cloud fees shown here are estimates from token receipts. Use the narrow dataset to illustrate trade-offs.

MCP invocation is outside the demonstration because there was no registered live MCP connection. OpenCode was excluded from live QA. Keep credential settings, private records, and internal diagnostics off screen.
