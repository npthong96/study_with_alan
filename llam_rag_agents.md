## Rules for writing pages (remember forever)

- **No references in pages.** Do not add a references list, a "References" section, or a `references:` field to any lesson, practice, guide or big exercise page. This applies to all pages written in the future too.
- **No interactive labs in pages.** Do not add interactive labs (folded "Interactive lab" boxes with sliders, buttons, calculators or playgrounds, and the scripts that run them) to any page. Explain with text, tables, code and static SVG figures instead. The quiz stays, and folded hint and solution boxes on practice pages are fine. This applies to all pages written in the future too.

---

Stage 1 has **23 lessons** in 5 parts. It takes about 11 weeks (8–10 hours a week, or 2–3 lessons a week). The goal: be able to build, evaluate and deploy AI agents as an AI agent engineer. You already know Deep Learning well, so I skip the neural network basics and go straight to what is new. 🔗 marks places where you can use your Computer Vision (CV) experience.

---

## Part A: LLM basics for Deep Learning people (week 1)

**Lesson 1: How an LLM is built**
1. [finished] Tokenization (BPE, SentencePiece), and why Vietnamese uses more tokens
2. [finished] Decoder-only Transformers and causal attention 🔗 compare with ViT/DETR
3. [finished] The training steps: pretraining → SFT → RLHF/DPO
4. [finished] Context window, KV cache, and the cost of long context
5. [finished] Reasoning models: how a model that "thinks" before it answers is different from a normal model

- **Practice (small):** Count tokens for 10 Vietnamese sentences and their English translations with 3 tokenizers and compute the Vietnamese "token tax"; estimate the KV cache memory of `Qwen2.5-7B` at 4K, 32K and 128K tokens and check one number against real memory use; give the same prompt to a base model and its instruct version and explain the difference.

**Lesson 2: How text is generated**
1. [finished] From logits to sampling: greedy, temperature, top-k, top-p
2. [finished] Stop sequences, max tokens, and streaming output
3. [finished] Why LLMs hallucinate (make things up)
4. [finished] Determinism, and how to get the same result again
5. [finished] Reading log-probabilities to measure confidence 🔗 like confidence scores in detection

- **Practice (small):** With a small open model in `transformers`, write your own generation loop: a sampler (greedy, temperature, top-k, top-p, seed), max tokens, a stop sequence and streamed printing. Check that the same seed gives the same text, and score 10 answers (5 of them traps) by average log-probability to see whether low confidence catches the made-up answers.

**Lesson 3: Models and how to run them**
1. [finished] Closed models through an API vs. open models (Qwen, Llama, Gemma…)
2. [finished] Running models on your own machine with Ollama / llama.cpp
3. [finished] An introduction to vLLM and serving ideas
4. [finished] Measuring cost per token, latency, and throughput
5. [finished] How to choose a model for your task, budget, and data rules

- **Practice (small):** Run two sizes of one open model locally (for example `qwen2.5:1.5b` and `qwen2.5:7b`) on 10 Vietnamese reviews. Measure time to first token, tokens per second and total time; estimate the API cost of 1,000 requests; write a five-line model choice backed by your numbers.

**Big exercise — Part A: An LLM report card for one Vietnamese task**
- **Requirements:** Choose one task with Vietnamese input and a 30-item test set (5 trap inputs whose answer is not knowable). Compare 3 models (1 API, 2 local sizes) on: token counts in Vietnamese vs. English, quality, temperature 0 vs. 0.8 consistency, logprob confidence (where available), hallucination on the traps, latency (median, p95, TTFT), tokens/s and cost per 1,000 requests, and one near-context-limit input. Hand in a rerunnable script, raw outputs (JSONL), a results CSV and a one-page recommendation with two charts.
- **Hints:** Start with 5 inputs and 1 model end to end; use one OpenAI-compatible client for all models; warm up local models before timing; use the API's `usage` numbers for cost; save raw outputs so you can re-score without new calls.

---

## Part B: Using LLMs in practice (weeks 2–3)

From Part B, each lesson also has **libraries/APIs**, **example code** and an **exercise**. You run the code on your own machine (Python). The website shows the code and the exercise only; it does not run code online. One client is used everywhere: the `openai` Python SDK, which works with cloud APIs and with local servers that speak the same API (Ollama, vLLM from Part A).

**Lesson 4: Prompt engineering**
1. The roles: system, user, and assistant
2. Few-shot prompting and how to choose good examples
3. Giving prompts a clear structure with delimiters, XML, or Markdown
4. Chain-of-thought, and when to use a reasoning model instead
5. Keeping versions of your prompts, the same way you do with code

- **Libraries / APIs:** `openai` SDK (Chat Completions: `messages`, `temperature`, `seed`), Ollama's OpenAI-compatible endpoint, `jinja2` for prompt templates (optional)
- **Example code:** one `chat()` helper that works with a cloud API or local Ollama; a prompt kept as a template file with a version number
- **Exercise:** keep 3 prompt versions (zero-shot, few-shot, structured) as files. Run each on 10 test inputs and compare a simple score (exact match or a checklist) in one table
- **Practice (small):** Take one weak prompt and write three versions (clear roles, few-shot, structured with XML/Markdown). Score them on 10 inputs and keep the best one as a versioned file.

**Lesson 5: Structured output**
1. [finished] JSON mode and JSON schema
2. [finished] Checking the result with Pydantic, and retrying when parsing fails
3. [finished] Constrained decoding (outlines, xgrammar)
4. [finished] Extracting information from text
5. [finished] Designing a schema that the model can fill in correctly

- **Libraries / APIs:** `pydantic` (`BaseModel`, `model_json_schema()`, `model_validate_json()`), `response_format` with JSON schema, `outlines` (constrained decoding), vLLM structured outputs (xgrammar), `instructor` (optional, after you write the retry loop yourself)
- **Example code:** a Pydantic model → JSON schema → API call → validate → retry with the error message when validation fails
- **Exercise:** extract fields from 20 messy texts (invoices or job posts) into a Pydantic model. Compare the failure rate of: plain prompt, JSON mode, JSON schema, and constrained decoding
- **Practice (small):** Extract five mixed Vietnamese/English receipts into a Pydantic schema (items, adjustments, total) with validation and retries, and score them field by field against hand-made gold answers.

**Lesson 6: Function calling / tool use**
1. Defining a tool schema (name, description, parameters)
2. The tool loop: the model asks → your code runs the tool → the result goes back to the model
3. Calling several tools at the same time
4. Handling tool errors and timeouts
5. Rules for designing tools that models use well

- **Libraries / APIs:** `openai` SDK `tools` / `tool_calls`, `pydantic` to build tool parameter schemas, `concurrent.futures` or `asyncio` for parallel calls and timeouts. No LangChain or agent frameworks yet: write the loop yourself first
- **Example code:** the full tool loop in about 50 lines: send tools → read `tool_calls` → run the Python function → send the result back as a `tool` message → repeat until a final answer
- **Exercise:** build an assistant with 3 tools (calculator, weather stub, search stub). Add parallel calls, a time limit, a tool that fails sometimes, and a maximum number of steps
- **Practice (small):** Add two tools (unit converter, date calculator) to a chat loop. One tool must fail sometimes; the loop must recover and stop after at most 5 steps.

**Lesson 7: Multimodal input** 🔗
1. Sending images to an LLM through an API, and how image tokens and cost are counted
2. Weak points of VLMs: counting objects, exact locations, small details
3. Why special detectors are still needed
4. Two ways to combine them: the VLM calls a detector, or the detector gives its results to the VLM
5. A quick test: compare a VLM with your own model on the same images

- **Libraries / APIs:** `openai` SDK image input (base64 `image_url`), a local VLM through Ollama (for example Qwen2.5-VL or Gemma 3), `ultralytics` (YOLO) or your own detector, `Pillow` to resize images and draw boxes
- **Example code:** send an image and a question to a VLM; count image tokens and cost; draw the detector's boxes next to the VLM's answer
- **Exercise:** run 20 images through a VLM and a detector, compare counts and positions, then build both pipelines: (a) the VLM calls the detector as a tool, (b) the detector's results go into the VLM prompt
- **Practice (small):** Ask a VLM to count objects in 10 of your own images and compare with your detector's counts. Write down where each one is better.

**Big exercise — Part B: A smart support inbox**
- **Requirements:** Process 30 customer messages (some with a screenshot): classify each one, extract order details with a strict schema and validation, call tools (order lookup and refund-policy stubs) to draft a reply, and handle image attachments with a VLM (and your detector when counting or locating matters). Report the failure rate, field accuracy, tool-call errors and cost per message.
- **Hints:** Reuse `ask_structured()` and your tool loop; keep prompts and schemas versioned; make tool stubs return realistic errors; test each step alone before joining them.

---

## Part C: RAG (weeks 4–5)

**Lesson 8: Embeddings and semantic search** 🔗
1. Text embedding models 🔗 link to metric learning / feature embeddings in CV
2. Cosine similarity and vector normalization
3. Choosing a multilingual embedding model that works well with Vietnamese
4. Reading the MTEB leaderboard with a critical eye
5. Image–text embeddings (CLIP) as a bridge to Stage 2

- **Practice (small):** Embed 50 sentences (Vietnamese and English, with paraphrases) with two embedding models. For each sentence find the nearest neighbors and compare which model groups paraphrases better.

**Lesson 9: Vector databases and indexing** 🔗
1. ANN algorithms: HNSW, IVF, PQ (🔗 you may have seen them in FAISS)
2. Qdrant and pgvector: setup and basic CRUD
3. Filtering by metadata
4. Hybrid search: BM25 together with dense vectors
5. Trade-offs of an index: speed, memory, and accuracy

- **Practice (small):** Load about 10,000 chunks into Qdrant or pgvector. Compare two HNSW settings on query speed, memory and recall@10 against exact search.

**Lesson 10: A basic RAG pipeline**
1. Loading and parsing documents (PDF, HTML, tables)
2. Chunking strategies: size, overlap, and following the document structure
3. Putting the search results into the prompt
4. Citing sources and grounding answers to reduce hallucination
5. Special points to watch when working with Vietnamese documents

- **Practice (small):** Build a basic RAG over one PDF manual (about 100 lines of code) that answers with citations. Test it with 10 questions.

**Lesson 11: Advanced RAG**
1. Reranking with a cross-encoder 🔗 like the two-stage step in detection
2. Query rewriting, multi-query, and HyDE
3. Parent-child chunking and contextual retrieval
4. Searching documents that have tables and images
5. When to use RAG, long context, or fine-tuning

- **Practice (small):** Add a reranker and query rewriting to the Lesson 10 RAG. Measure the change on the same 10 questions.

**Lesson 12: Evaluating RAG** 🔗
1. Retrieval metrics: recall@k, MRR, nDCG 🔗 the same way of thinking as mAP
2. Generation metrics: faithfulness and answer relevance
3. Using an LLM as a judge (LLM-as-judge), and its limits
4. Building a standard test set (golden set)
5. Automatic evaluation with Ragas

- **Practice (small):** Make a 30-question golden set for your RAG and report recall@5, MRR and faithfulness.

**Big exercise — Part C: Question answering over Vietnamese documents**
- **Requirements:** Build a RAG system over at least 20 documents (PDF/HTML, some with tables) with hybrid search, reranking and cited answers. Evaluate it on a 50-question golden set (retrieval: recall@k, MRR; answers: faithfulness, relevance) and compare with a long-context baseline that puts whole documents into the prompt.
- **Hints:** Look at the chunks you retrieve before blaming the LLM; tune chunking first; keep the golden set fixed while you change the system; log cost per question.

---

## Part D: Agents (weeks 6–9)

**Lesson 13: How agents work**
1. The ReAct loop: think → act → observe
2. Fixed workflows vs. agents that decide for themselves, and when you should not use an agent
3. Planning patterns: plan-and-execute, reflection (self-critique), and routing between models
4. Short-term and long-term memory: an overview
5. Stop conditions and step limits

- **Practice (small):** For one task, draw the ReAct loop and a plan-and-execute version. Write down when a fixed workflow would be better than either.

**Lesson 14: Build an agent without a framework**
1. Write the tool-calling loop in plain Python
2. Manage state and conversation history
3. Handle errors, retries, and a token budget
4. Log and trace every step
5. Build it yourself to understand what frameworks do behind the scenes

- **Practice (small):** Build a 3-tool agent in plain Python with a step limit, a token budget and a JSONL trace of every step.

**Lesson 15: Context engineering and memory**
1. What goes into the context at each step (system prompt, tools, history, tool results) and the token budget
2. Trimming and summarizing long histories (compaction)
3. Large tool results: truncate, paginate, or store them outside the context and refer to them by id
4. Long-term memory: what to save, where to save it (files, vector store, database), and how to recall it
5. Saving and resuming agent state (checkpoints)

- **Practice (small):** Give your Lesson 14 agent a task that needs 30+ steps. Add history summarization and tool-result truncation, then compare tokens per step and success rate before and after. Stop the run halfway and resume it from a checkpoint.

**Lesson 16: Frameworks, agent SDKs and MCP**
1. LangChain / LlamaIndex: just enough to use them
2. LangGraph: agents as state graphs, with checkpoints
3. Agent SDKs: OpenAI Agents SDK, Claude Agent SDK, PydanticAI, Google ADK: what each one gives you
4. MCP: how servers, clients, tools, and resources fit together; package your own tools as an MCP server
5. How to decide: use a framework or SDK, or write your own

- **Practice (small):** Package two tools from Lesson 14 as an MCP server and call them from an MCP client. Rebuild the Lesson 14 agent with one agent SDK and compare code size and traces.

**Lesson 17: Agents that run code and use computers**
1. Code-executing agents: why they are powerful (data analysis, calculations, file work)
2. Sandboxing: containers, no network by default, limited files, timeouts, and memory limits
3. Browser and computer-use agents: how they see and act, and where they fail
4. Permissions: least privilege, read-only by default, approval before writing or spending
5. Testing safely with fake environments

- **Practice (small):** Give an agent a Python-execution tool inside a Docker container with no network, a 10-second timeout and a memory limit. Ask it to analyze a CSV file, then try 3 harmful requests and check that the sandbox blocks them.

**Lesson 18: Multi-agent systems, reliability and security**
1. The orchestrator–worker pattern
2. Guardrails: checking inputs and outputs
3. Human-in-the-loop for risky steps
4. Prompt injection and how to defend against it
5. Security beyond prompt injection: secrets, least-privilege tools, data privacy, and audit logs

- **Practice (small):** Attack your own agent with 5 prompt-injection texts. Add one guardrail and count how many attacks still work. Check that no secret ever appears in your traces.

**Lesson 19: Observing and evaluating agents**
1. Tracing with Langfuse or LangSmith
2. Evaluating the whole process (trajectory), not only the final answer
3. Regression tests when you change a prompt or model
4. Measuring cost and success rate for each type of task
5. Common failures: calling the wrong tool, endless loops

- **Practice (small):** Trace 20 runs of your agent, label the failures by type, and turn 5 of them into regression tests.

**Lesson 20: Deploying agents**
1. Serving an agent as an API and streaming its steps to a UI
2. Long-running tasks: queues, background workers, and resuming after a crash (durable execution)
3. Rate limits, retries with backoff, timeouts, and fallback models
4. Controlling cost and latency: caching, model routing, per-run budgets, and alerts
5. Monitoring in production: traces, success rate, cost dashboards

- **Practice (small):** Serve your agent with FastAPI and stream its steps to a simple web page. Add retries with backoff, a fallback model and a per-run cost limit. Kill the worker in the middle of a run and resume it.

**Big exercise — Part D: A research assistant agent**
- **Requirements:** Build an agent with at least 4 tools (search or RAG, sandboxed code execution, a file writer, and one of your own). It needs a step limit, a token budget, context trimming, input/output guardrails, and human approval for risky actions. Deploy it as a streaming API that can resume interrupted runs. Trace every run and evaluate the trajectories on 20 tasks: success rate, steps, cost, and the failure types you find.
- **Hints:** Write the plain-Python version first, then decide if an SDK helps; run code only inside the sandbox; test prompt injection on purpose; turn every failure you fix into a regression test; watch tokens per step as runs get longer.

---

## Part E: Final project (weeks 10–11) 🔗

**Lesson 21: Turn a CV model into a tool**
1. Build an API for a detector and stereo matching with FastAPI
2. Design input/output schemas that an LLM can understand easily
3. Return text results together with an image that shows bounding boxes
4. Reduce latency when the agent calls the tool many times
5. Package everything with Docker

- **Practice (small):** Wrap your detector in a FastAPI endpoint with a Pydantic response schema that also returns an image with boxes. Measure latency over 20 calls.

**Lesson 22: An agent that understands images**
1. The LLM controls the detector and stereo model (count objects, measure distance, compare)
2. Put your CV models on an MCP server
3. Combine RAG with technical documents from your field
4. Build a demo UI with Gradio or Streamlit
5. Write convincing demo scenarios

- **Practice (small):** Let an LLM call your detector endpoint as a tool to answer questions like "how many X, and which one is closest?" on 10 images.

**Lesson 23: Finish and present**
1. A set of test questions and a way to measure accuracy
2. Report latency and cost for each query
3. Write a README with an architecture diagram and a demo video
4. Write a technical blog post in English
5. Self-review: which skills you have reached, and what to prepare for Stage 2

- **Practice (small):** Present your project in 5 minutes to a friend (or record it). Write down three questions you could not answer well.

**Big exercise — Part E: Final project: an agent that understands images**
- **Requirements:** Expose your detector and stereo model as tools (FastAPI or MCP), let an LLM agent combine them with RAG over your technical documents, and ship a demo UI. Provide a test set with accuracy, latency and cost per query, a README with an architecture diagram, a demo video and a blog post in English.
- **Hints:** Fix the tool input/output schemas early; cache tool results to cut latency; prepare demo scenarios that show both strengths and honest limits.
