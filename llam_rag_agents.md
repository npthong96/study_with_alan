## Rules for writing pages (remember forever)

- **No references in pages.** Do not add a references list, a "References" section, or a `references:` field to any lesson, practice, guide or big exercise page. This applies to all pages written in the future too.
- **No interactive labs in pages.** Do not add interactive labs (folded "Interactive lab" boxes with sliders, buttons, calculators or playgrounds, and the scripts that run them) to any page. Explain with text, tables, code and static SVG figures instead. The quiz stays, and folded hint and solution boxes on practice pages are fine. This applies to all pages written in the future too.
- **All other writing rules are in `rules/ai_agens_rules.md`** (general rules: `CLAUDE.md`): the Mission (practice first, as fast as possible), "Must know" / "Nice to read" on every section, example outputs instead of running code, introduce an API before using it, and a "Useful APIs" recall in every exercise section.

---

**Mission: learn to build AI agents in practice, as fast as possible.** This is not a full course in LLM theory. Every unit must help you build or run something real; theory is kept only where it helps you use a tool well or avoid a common mistake. You already know Deep Learning well, so neural network basics are skipped. 🔗 marks places where you can use your Computer Vision (CV) experience. *(nice to read)* marks topics you can skip on a first pass.

**How this plan is built**
- **Order = study order.** Every unit lists what it *builds on*; it only uses ideas and APIs from earlier units. Read the units from top to bottom.
- **A unit** is about 5 short lessons (one site page each) plus one practice. On the site, practice pages are called "Practice - Lesson N", where N is the unit number.
- **One growing project.** From Unit 4, every practice adds a reusable piece to one repo, `agent-lab/`. You never throw practice code away: by the end, the practices together are your agent. Each practice says which file it adds.
- **Libraries / APIs (new)** lists what a unit introduces. Later units only use what is already introduced (rule in `rules/ai_agens_rules.md`).
- **Time:** about 8–10 hours a week, about one unit a week. Big exercises take about one week each.

**Milestones**

| Week | You can… | After |
|---|---|---|
| 0 | call local and cloud models; understand tokens, context, sampling, cost | Setup guides + Part A units (done) |
| 3 | run your **first working agent** with tools, in plain Python | Unit 7 |
| 4 | ship a small multi-step assistant (big exercise B) | Big exercise B |
| 5 | choose the best model for your agent with your own numbers (big exercise A) | Part B |
| 10 | give your agent a **knowledge base** (RAG) and measure its quality | Part C |
| 16 | make the agent **reliable, safe and deployed** on a real cloud host | Part D |
| 20 | present a **final project**: an agent that uses your own CV models | Part E |

**The `agent-lab/` repo, built by the practices**

| File | Added in | What it is |
|---|---|---|
| `llm.py` | Unit 4 | one `chat()` helper for Ollama and cloud models, prompt files with versions |
| `schemas.py`, `structured.py` | Unit 5 | Pydantic schemas and `ask_structured()` with validation and retries |
| `tools.py` | Unit 6 | tool registry: schema + Python function + timeout |
| `agent.py`, `traces/` | Unit 7 | the agent loop with step limit, token budget and JSONL traces |
| `rag/` | Units 8–11 | embeddings, vector store, `search_docs` tool, reranker |
| `evals/` | Units 10, 13 | golden sets, scorers, regression tests |
| `memory.py` | Unit 12 | history compaction, tool-result store, checkpoints |
| `mcp_server.py` | Unit 14 | your tools as an MCP server |
| `sandbox/`, `guards.py` | Unit 15 | Docker code runner, permissions, guardrails |
| `api/`, `Dockerfile` | Unit 16 | FastAPI service with streaming and resume, deployed to a cloud host |
| `vision/` | Units 17–18 | VLM helper and your detector as a tool |

---

## Before Part A: Setup (done)

- **Setup - OpenAI API**: API key, first call, streaming, errors, cost.
- **Setup - Ollama**: local models, the OpenAI-compatible API, context length, cleanup, and the messages structure (roles) with open exercises.

---

## Part A: LLM basics for Deep Learning people (done: background, read when you need it)

**Unit 1: How an LLM is built**
1. [finished] Tokenization (BPE, SentencePiece), and why Vietnamese uses more tokens
2. [finished] Decoder-only Transformers and causal attention 🔗 compare with ViT/DETR *(nice to read)*
3. [finished] The training steps: pretraining → SFT → RLHF/DPO *(nice to read)*
4. [finished] Context window, KV cache, and the cost of long context

- **Practice (small):** Count tokens for 10 Vietnamese sentences and their English translations with 3 tokenizers and compute the Vietnamese "token tax"; estimate the KV cache memory of `Qwen2.5-7B` at 4K, 32K and 128K tokens and check one number against real memory use; give the same prompt to a base model and its instruct version and explain the difference.

**Unit 2: How text is generated** — *builds on: Unit 1*
1. [finished] From logits to sampling: greedy, temperature, top-k, top-p
2. [finished] Stop sequences, max tokens, and streaming output
3. [finished] Why LLMs hallucinate (make things up)
4. [finished] Determinism, and how to get the same result again
5. [finished] Reading log-probabilities to measure confidence 🔗 like confidence scores in detection
6. [finished] Reasoning models: how a model that "thinks" before it answers is different from a normal model (moved here from Unit 1: it uses temperature, max tokens, streaming and seeds from this unit)

- **Practice (small, optional, placed after topic 5 and before topic 6, because it practises topics 1–5 only):** With a small open model in `transformers`, write your own generation loop: a sampler (greedy, temperature, top-k, top-p, seed), max tokens, a stop sequence and streamed printing. Check that the same seed gives the same text, and score 10 answers (5 of them traps) by average log-probability to see whether low confidence catches the made-up answers.

**Unit 3: Models and how to run them** — *builds on: Units 1–2*
1. [finished] Closed models through an API vs. open models (Qwen, Llama, Gemma…)
2. [finished] Running models on your own machine with Ollama / llama.cpp
3. [finished] An introduction to vLLM and serving ideas *(nice to read)*
4. [finished] Measuring cost per token, latency, and throughput
5. [finished] How to choose a model for your task, budget, and data rules

- **Practice (small):** Run two sizes of one open model locally (for example `qwen2.5:1.5b` and `qwen2.5:7b`) on 10 Vietnamese reviews. Measure time to first token, tokens per second and total time; estimate the API cost of 1,000 requests; write a five-line model choice backed by your numbers.

*Big exercise A (the model report card) moved to after Big exercise B: see Part B.*

---

---

## Part B: Your first agent (weeks 1–5)

*Site topic: "LLM in Practice" (Units 4–6, pages 1–15), then "Agents" (Unit 7).*

**Unit 4: Prompt engineering** (done) — *builds on: Setup guides (roles), Unit 2 (temperature, reasoning models)*
1. [finished] The roles: system, user and assistant (short recall: first taught in Setup - Ollama, section 12)
2. [finished] Few-shot prompting and how to choose good examples
3. [finished] Giving prompts a clear structure with delimiters, XML or Markdown
4. [finished] Chain-of-thought, and when to use a reasoning model instead (recall LLM Basics - 10)
5. [finished] A tiny test set: keep prompts in versioned files and score each version on the same inputs

- **Libraries / APIs (new):** `chat()` helper on the `openai` SDK (works with Ollama and the cloud); prompt templates as plain text files with `str.format` (no extra library)
- **Practice → `agent-lab/llm.py`** (done): write `chat()` and a prompt-file loader. Take one weak Vietnamese classification prompt, write three versions (clear roles, few-shot, structured), score them on 10 inputs with exact match, and keep the best as `prompts/classify_v3.txt`.

**Unit 5: Structured output** (done) — *builds on: Unit 4*
1. [finished] JSON mode and JSON schema
2. [finished] Checking the result with Pydantic, and retrying when parsing fails
3. [finished] Constrained decoding (outlines, xgrammar) *(nice to read)*
4. [finished] Extracting information from text
5. [finished] Designing a schema that the model can fill in correctly

- **Libraries / APIs (new):** `pydantic` (`BaseModel`, `model_json_schema()`, `model_validate_json()`), `response_format` with JSON schema; `outlines` and vLLM structured outputs *(nice to read)*
- **Practice → `agent-lab/schemas.py`, `structured.py`** (done): extract five mixed Vietnamese/English receipts into a Pydantic schema with validation and retries, and score them field by field against gold answers.

**Unit 6: Function calling / tool use** (done) — *builds on: Unit 5 (tool parameters are JSON schemas)*
1. [finished] Defining a tool: name, description and parameters (a Pydantic model → JSON schema)
2. [finished] One tool call, step by step: the model asks → your code runs the function → the result goes back as a `tool` message
3. [finished] Several tool calls in one answer (parallel calls)
4. [finished] Tool errors and timeouts: return the error to the model as text, never crash
5. [finished] Rules for tools that models use well: clear names, few parameters, short results

- **Libraries / APIs (new):** `openai` SDK `tools`, `tool_choice`, `message.tool_calls`, the `tool` role with `tool_call_id`; `concurrent.futures` for timeouts
- **Practice → `agent-lab/tools.py`** (done): a small tool registry (schema + function + timeout). Add a calculator, a unit converter and a date calculator; one tool must fail sometimes. Test 10 questions and log which tool the model chose and with which arguments.

**Unit 7: Your first agent** (lessons done; practice to do) — *builds on: Unit 6 (tool calls), Unit 2 (max tokens, finish reason)*
1. [finished] What an agent is: a model in a loop with tools. The ReAct idea: think → act → observe
2. [finished] Workflows vs. agents: when a fixed sequence of calls is better, and when you should not use an agent
3. [finished] The agent loop in plain Python: send tools → read `tool_calls` → run them → send results → repeat until a final answer
4. [finished] Stop conditions: step limit, token budget, no-progress detection
5. [finished] Log every step to a JSONL trace, and read traces to debug

- **Libraries / APIs (new):** none: plain Python on top of Units 4–6 (`json` for traces)
- **Practice → `agent-lab/agent.py`** (to do): an agent with the 3 tools from Unit 6, a 5-step limit, a token budget and a JSONL trace. Give it 10 multi-step questions (for example "How many days from today to Tết, in weeks?"). Read the traces of the 2 worst runs and fix one tool description.

**Big exercise — Part B: A smart support inbox** (to do) — *uses Units 4–7*
- **Requirements:** Process 30 customer messages (text only): classify each one (Unit 4), extract order details with a strict schema and validation (Unit 5), and let the agent call tools (order lookup and refund-policy stubs) to draft a reply (Units 6–7). Report the failure rate, field accuracy, tool-call errors, steps per message and cost per message.
- **Hints:** Reuse `chat()`, `ask_structured()`, the tool registry and the agent loop; make tool stubs return realistic errors; test each step alone before joining them; read the traces before changing prompts.

**Big exercise — Part A (do it here, after Big exercise B): An LLM report card for your agent** — *uses Units 1–3 and your Part B agent*
- **Why here:** you need it when you choose the model for a real agent, so it is done on your inbox agent instead of a separate task.
- **Requirements:** Choose one step of your inbox agent (classification or extraction; any other Vietnamese task also works) and a 30-item test set (5 trap inputs whose answer is not knowable). Compare 3 models (1 API, 2 local sizes) on: token counts in Vietnamese vs. English, quality, temperature 0 vs. 0.8 consistency, logprob confidence (where available), hallucination on the traps, latency (median, p95, TTFT), tokens/s and cost per 1,000 requests, and one near-context-limit input. Hand in a rerunnable script, raw outputs (JSONL), a results CSV and a one-page recommendation with two charts.
- **Hints:** Start with 5 inputs and 1 model end to end; use one OpenAI-compatible client for all models; warm up local models before timing; use the API's `usage` numbers for cost; save raw outputs so you can re-score without new calls.

---

## Part C: Knowledge for your agent: RAG (weeks 6–10)

*Site topic: "RAG". Goal: a `search_docs` tool your agent can call, with measured quality.*

**Unit 8: Embeddings and vector search** 🔗 — *builds on: Unit 7 (the agent will use search as a tool)*
1. Text embeddings and cosine similarity 🔗 the same idea as feature embeddings / metric learning in CV
2. Choosing a multilingual embedding model that works well with Vietnamese (test it on your own data; leaderboards like MTEB are a rough guide *(nice to read)*)
3. A vector database: Qdrant (or pgvector) setup, insert, search, delete
4. Filtering by metadata (source, date, language)
5. Hybrid search: BM25 keywords together with dense vectors; index settings and how ANN works *(nice to read: only the settings you need)*

- **Libraries / APIs (new):** an embeddings endpoint through the `openai` SDK (Ollama embedding models or a cloud model), `qdrant-client` in local mode (no server or Docker needed; a Qdrant server comes later, with Docker in Unit 15), `rank_bm25`
- **Practice → `agent-lab/rag/index.py`:** embed 50 Vietnamese/English sentences (with paraphrases) with two embedding models, compare which one finds the paraphrases, then load the better one into Qdrant with metadata and try filtered and hybrid search.

**Unit 9: A basic RAG pipeline as an agent tool** — *builds on: Unit 8, Unit 7, LLM Basics - 7 (hallucination)*
1. Loading and parsing documents (PDF, HTML, tables)
2. Chunking: size, overlap, and following the document structure; special points for Vietnamese text
3. Putting search results into the prompt, with sources
4. Citing sources and answering "I don't know" when the documents do not say
5. Agentic RAG: `search_docs` as a tool, so the agent decides when and what to search

- **Libraries / APIs (new):** `pypdf` (or `pymupdf`), `beautifulsoup4`
- **Practice → `agent-lab/rag/search.py`:** build RAG over one PDF manual (about 100 lines), expose it as the `search_docs` tool, and ask your Unit 7 agent 10 questions. Check every citation by hand.

**Unit 10: Evaluating RAG** 🔗 — *builds on: Unit 9, Unit 5 (structured judge output)*
1. A golden set: questions, the right chunks and reference answers
2. Retrieval metrics: recall@k and MRR 🔗 the same way of thinking as mAP
3. Answer metrics: faithfulness (is it supported by the sources?) and relevance
4. LLM-as-judge with a strict output schema, and its limits (check the judge against your own labels)
5. Ragas for automatic evaluation *(nice to read)*

- **Libraries / APIs (new):** your own scorers in `evals/`; `ragas` *(nice to read)*
- **Practice → `agent-lab/evals/rag_eval.py`:** make a 30-question golden set for your Unit 9 RAG and report recall@5, MRR and faithfulness. This is the baseline for Unit 11.

**Unit 11: Advanced RAG** — *builds on: Unit 10 (measure every change)*
1. Reranking with a cross-encoder 🔗 like the two-stage step in detection
2. Query rewriting and multi-query (HyDE *(nice to read)*)
3. Parent-child chunking and contextual retrieval
4. Documents with tables and images
5. When to use RAG, long context or fine-tuning (recall LLM Basics - 4)

- **Libraries / APIs (new):** a cross-encoder reranker (`sentence-transformers` `CrossEncoder`, or a reranker API)
- **Practice → `agent-lab/rag/rerank.py`:** add a reranker and query rewriting to your RAG, one at a time, and measure each change on the Unit 10 golden set. Keep only what improves the numbers.

**Big exercise — Part C: Question answering over Vietnamese documents** — *uses Units 8–11*
- **Requirements:** A RAG tool over at least 20 documents (PDF/HTML, some with tables) with hybrid search, reranking and cited answers, used by your agent. Evaluate it on a 50-question golden set (recall@k, MRR, faithfulness, relevance) and compare with a long-context baseline that puts whole documents into the prompt.
- **Hints:** Look at the retrieved chunks before blaming the LLM; tune chunking first; keep the golden set fixed while you change the system; log cost per question.

---

## Part D: Reliable, safe and deployed agents (weeks 11–16)

*Site topic: "Agents".*

**Unit 12: Context engineering and memory** — *builds on: Unit 7 (agent loop), Unit 9 (large tool results), LLM Basics - 4 (context window)*
1. What goes into the context at each step (system prompt, tools, history, tool results), and the token budget
2. Trimming and summarizing long histories (compaction)
3. Large tool results: truncate, paginate, or store them outside the context and refer to them by id
4. Long-term memory: what to save, where (files, vector store from Unit 8, database), and how to recall it
5. Saving and resuming agent state (checkpoints)

- **Libraries / APIs (new):** none: plain Python + your Unit 8 vector store; `sqlite3` for checkpoints
- **Practice → `agent-lab/memory.py`:** give your agent a task that needs 30+ steps. Add history compaction and tool-result truncation, then compare tokens per step and success before and after. Stop a run halfway and resume it from a checkpoint.

**Unit 13: Observing and evaluating agents** — *builds on: Unit 7 (JSONL traces), Unit 10 (golden sets, LLM-as-judge)*
1. Tracing with Langfuse (free cloud plan; self-hosting needs Docker, Unit 15): from your JSONL traces to a dashboard
2. Evaluating the whole run (trajectory), not only the final answer
3. Measuring success rate, steps and cost for each type of task
4. Common failures: wrong tool, bad arguments, endless loops, giving up too early
5. Regression tests when you change a prompt, a tool or a model

- **Libraries / APIs (new):** `langfuse` SDK (LangSmith *(nice to read)*), `pytest` for regression tests
- **Practice → `agent-lab/evals/agent_eval.py`:** trace 20 runs, label the failures by type, and turn 5 of them into regression tests that run with one command. You will use these tests in every later unit.

**Unit 14: Frameworks, agent SDKs, MCP and multi-agent** — *builds on: Units 7, 12, 13 (compare a framework with your own loop, using your tests)*
1. MCP: servers, clients, tools and resources; package your own tools as an MCP server
2. Agent SDKs: OpenAI Agents SDK, PydanticAI, Claude Agent SDK: what each one gives you
3. LangGraph: agents as state graphs, with checkpoints (LangChain / LlamaIndex: just enough to read other people's code *(nice to read)*)
4. Multi-agent: the orchestrator–worker pattern, and when one agent is enough
5. How to decide: a framework or SDK, or your own loop

- **Libraries / APIs (new):** `mcp` Python SDK, one agent SDK (for example `openai-agents` or `pydantic-ai`), `langgraph` *(nice to read)*
- **Practice → `agent-lab/mcp_server.py`:** package your tools as an MCP server and call them from an MCP client. Rebuild your agent with one SDK, run your Unit 13 regression tests on both versions, and compare code size, success rate and cost.

**Unit 15: Safe agents: sandboxes, permissions and prompt injection** — *builds on: Unit 6 (tools), Unit 9 (documents can contain attacks), Unit 13 (measure attacks)*
1. Code-running agents: why they are powerful (data analysis, calculations, files)
2. Sandboxing with Docker: no network by default, limited files, time and memory limits
3. Permissions: least privilege, read-only by default, human approval before writing or spending
4. Prompt injection (direct, and hidden in documents or tool results) and how to defend against it
5. Guardrails on inputs and outputs; secrets and private data never in prompts or traces; browser and computer-use agents *(nice to read)*

- **Libraries / APIs (new):** Docker basics (`docker run` with limits) and the `docker` Python SDK
- **Practice → `agent-lab/sandbox/`, `guards.py`:** a Python-execution tool inside a Docker container with no network, a 10-second timeout and a memory limit; ask the agent to analyze a CSV. Then attack your agent with 5 prompt-injection texts (2 hidden in RAG documents), add one guardrail and an approval step, and count how many attacks still work. Check that no secret appears in your traces.

**Unit 16: Deploying agents** — *builds on: Units 12 (checkpoints), 13 (monitoring), 15 (Docker), LLM Basics - 6 (streaming), Setup - OpenAI API (retries, secrets)*
1. Serving an agent as an API, and streaming its steps to a UI
2. Long-running tasks: background workers and resuming after a crash
3. Rate limits, retries with backoff, timeouts and fallback models
4. Controlling cost and latency: caching, routing easy tasks to small models, per-run budgets
5. Monitoring in production: traces, success rate, cost alerts
6. Deploying to a real cloud host: build a Docker image, push it to a container platform (for example Google Cloud Run, Render or Fly.io), set secrets as environment variables (never in the image), get an HTTPS URL, and read the logs. In production the agent calls a cloud model API, because a small server has no GPU for Ollama.

- **Libraries / APIs (new):** `fastapi`, `uvicorn`, server-sent events for streaming; a `Dockerfile` for the API; the command-line tool of one container platform (for example `gcloud`, `flyctl`)
- **Practice → `agent-lab/api/`:** serve your agent with FastAPI and stream its steps to a simple web page. Add retries with backoff, a fallback model and a per-run cost limit. Kill the worker during a run and resume it. Then deploy it to a cloud host: open the HTTPS URL from your phone, run one task, and find that run in the platform logs and in Langfuse. Set a spending limit on the platform and on the model API first.

**Big exercise — Part D: A research assistant agent** — *uses Units 7–16*
- **Requirements:** An agent with at least 4 tools (RAG search, sandboxed code execution, a file writer, and one of your own, for example over MCP). It needs a step limit, a token budget, context compaction, guardrails and human approval for risky actions. Deploy it on a real cloud host as a streaming API (HTTPS, secrets in environment variables) that can resume interrupted runs. Trace every run and evaluate 20 tasks: success rate, steps, cost and failure types.
- **Hints:** Start from your `agent-lab/` pieces; run code only inside the sandbox; test prompt injection on purpose; turn every fixed failure into a regression test; watch tokens per step on long runs.

---

## Part E: Agents that see, and your final project (weeks 17–20) 🔗

*Site topic: "Vision agents".*

**Unit 17: Multimodal input** 🔗 — *builds on: Unit 6 (tools), Unit 7 (agent), Unit 3 (cost)*
1. Sending images to a model through the API; how image tokens and cost are counted
2. Weak points of vision-language models (VLMs): counting objects, exact positions, small details
3. Why special detectors are still needed
4. Two ways to combine them: the VLM calls a detector as a tool, or the detector's results go into the VLM prompt
5. A quick test: a VLM against your own model on the same images

- **Libraries / APIs (new):** image input in the `openai` SDK (base64 `image_url`), a local VLM through Ollama (for example Qwen2.5-VL or Gemma 3), `Pillow`
- **Practice → `agent-lab/vision/vlm.py`:** ask a VLM to count objects in 10 of your own images and compare with your detector; then let the agent call the detector as a tool for the images where the VLM was wrong.

**Unit 18: Turn a CV model into a tool** 🔗 — *builds on: Unit 16 (FastAPI), Unit 5 (schemas), Unit 14 (MCP), Unit 15 (Docker)*
1. An API for your detector and stereo matching with FastAPI
2. Input/output schemas that an LLM understands easily
3. Returning text results together with an image with bounding boxes
4. Reducing latency when the agent calls the tool many times (batching, caching)
5. Packaging with Docker, and exposing the tools over MCP

- **Libraries / APIs (new):** `ultralytics` (or your own detector code); everything else is from earlier units
- **Practice → `agent-lab/vision/detector_api.py`:** wrap your detector in a FastAPI endpoint and an MCP tool with a Pydantic response that also returns an image with boxes. Measure latency over 20 calls.

**Unit 19: Final project: build, evaluate, present** 🔗 — *builds on: everything*
1. The agent controls the detector and stereo model (count objects, measure distance, compare)
2. Combine it with RAG over technical documents from your field
3. A demo UI with Gradio
4. A test set with accuracy, latency and cost per query
5. A README with an architecture diagram, a demo video and a short blog post in English; self-review for Stage 2

- **Libraries / APIs (new):** `gradio`
- **Practice:** present your project in 5 minutes to a friend (or record it). Write down three questions you could not answer well.

**Big exercise — Part E: Final project: an agent that understands images**
- **Requirements:** Expose your detector and stereo model as tools (FastAPI or MCP), let an agent combine them with RAG over your technical documents, and ship a demo UI. Provide a test set with accuracy, latency and cost per query, a README with an architecture diagram, a demo video and a blog post in English.
- **Hints:** Fix the tool schemas early; cache tool results to cut latency; prepare demo scenarios that show both strengths and honest limits; reuse your regression tests from Unit 13.

---

## Later (Stage 2)

Topics moved out of Stage 1 because they do not help you build your first agents:
- Image–text embeddings (CLIP) as a bridge to Stage 2 (was in the embeddings unit).
- Fine-tuning small models for one task (only after RAG and prompting are not enough).
- Browser and computer-use agents in depth.
