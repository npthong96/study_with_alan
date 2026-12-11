Stage 1 has **20 lessons** in 5 parts. It takes about 8 weeks (8–10 hours a week, or 2–3 lessons a week). You already know Deep Learning well, so I skip the neural network basics and go straight to what is new. 🔗 marks places where you can use your Computer Vision (CV) experience.

---

## Part A: LLM basics for Deep Learning people (week 1)

**Lesson 1: How an LLM is built**
1. [finished] Tokenization (BPE, SentencePiece), and why Vietnamese uses more tokens
2. [finished] Decoder-only Transformers and causal attention 🔗 compare with ViT/DETR
3. [finished] The training steps: pretraining → SFT → RLHF/DPO
4. [finished] Context window, KV cache, and the cost of long context
5. [finished] Reasoning models: how a model that "thinks" before it answers is different from a normal model

**Lesson 2: How text is generated**
1. [finished] From logits to sampling: greedy, temperature, top-k, top-p
2. [finished] Stop sequences, max tokens, and streaming output
3. [finished] Why LLMs hallucinate (make things up)
4. [finished] Determinism, and how to get the same result again
5. [finished] Reading log-probabilities to measure confidence 🔗 like confidence scores in detection

**Lesson 3: Models and how to run them**
1. [finished] Closed models through an API vs. open models (Qwen, Llama, Gemma…)
2. [finished] Running models on your own machine with Ollama / llama.cpp
3. [finished] An introduction to vLLM and serving ideas
4. [finished] Measuring cost per token, latency, and throughput
5. [finished] How to choose a model for your task, budget, and data rules

---

## Part B: Using LLMs in practice (weeks 2–3)

**Lesson 4: Prompt engineering**
1. The roles: system, user, and assistant
2. Few-shot prompting and how to choose good examples
3. Giving prompts a clear structure with delimiters, XML, or Markdown
4. Chain-of-thought, and when to use a reasoning model instead
5. Keeping versions of your prompts, the same way you do with code

**Lesson 5: Structured output**
1. JSON mode and JSON schema
2. Checking the result with Pydantic, and retrying when parsing fails
3. Constrained decoding (outlines, xgrammar)
4. Extracting information from text
5. Designing a schema that the model can fill in correctly

**Lesson 6: Function calling / tool use**
1. Defining a tool schema (name, description, parameters)
2. The tool loop: the model asks → your code runs the tool → the result goes back to the model
3. Calling several tools at the same time
4. Handling tool errors and timeouts
5. Rules for designing tools that models use well

**Lesson 7: Multimodal input** 🔗
1. Sending images to an LLM through an API, and how image tokens and cost are counted
2. Weak points of VLMs: counting objects, exact locations, small details
3. Why special detectors are still needed
4. Two ways to combine them: the VLM calls a detector, or the detector gives its results to the VLM
5. A quick test: compare a VLM with your own model on the same images

---

## Part C: RAG (weeks 3–5)

**Lesson 8: Embeddings and semantic search** 🔗
1. Text embedding models 🔗 link to metric learning / feature embeddings in CV
2. Cosine similarity and vector normalization
3. Choosing a multilingual embedding model that works well with Vietnamese
4. Reading the MTEB leaderboard with a critical eye
5. Image–text embeddings (CLIP) as a bridge to Stage 2

**Lesson 9: Vector databases and indexing** 🔗
1. ANN algorithms: HNSW, IVF, PQ (🔗 you may have seen them in FAISS)
2. Qdrant and pgvector: setup and basic CRUD
3. Filtering by metadata
4. Hybrid search: BM25 together with dense vectors
5. Trade-offs of an index: speed, memory, and accuracy

**Lesson 10: A basic RAG pipeline**
1. Loading and parsing documents (PDF, HTML, tables)
2. Chunking strategies: size, overlap, and following the document structure
3. Putting the search results into the prompt
4. Citing sources and grounding answers to reduce hallucination
5. Special points to watch when working with Vietnamese documents

**Lesson 11: Advanced RAG**
1. Reranking with a cross-encoder 🔗 like the two-stage step in detection
2. Query rewriting, multi-query, and HyDE
3. Parent-child chunking and contextual retrieval
4. Searching documents that have tables and images
5. When to use RAG, long context, or fine-tuning

**Lesson 12: Evaluating RAG** 🔗
1. Retrieval metrics: recall@k, MRR, nDCG 🔗 the same way of thinking as mAP
2. Generation metrics: faithfulness and answer relevance
3. Using an LLM as a judge (LLM-as-judge), and its limits
4. Building a standard test set (golden set)
5. Automatic evaluation with Ragas

---

## Part D: Agents (weeks 5–7)

**Lesson 13: How agents work**
1. The ReAct loop: think → act → observe
2. Fixed workflows vs. agents that decide for themselves
3. When you should not use an agent
4. Short-term and long-term memory
5. Stop conditions and step limits

**Lesson 14: Build an agent without a framework**
1. Write the tool-calling loop in plain Python
2. Manage state and conversation history
3. Handle errors, retries, and a token budget
4. Log and trace every step
5. Build it yourself to understand what frameworks do behind the scenes

**Lesson 15: Frameworks and MCP**
1. LangChain / LlamaIndex: just enough to use them
2. LangGraph: agents as state graphs
3. MCP: how servers, clients, tools, and resources fit together
4. Package your own tools as an MCP server
5. How to decide: use a framework or write your own

**Lesson 16: Multi-agent systems and reliability**
1. The orchestrator–worker pattern
2. Guardrails: checking inputs and outputs
3. Human-in-the-loop for risky steps
4. Prompt injection and how to defend against it
5. Controlling cost and latency

**Lesson 17: Observing and evaluating agents**
1. Tracing with Langfuse or LangSmith
2. Evaluating the whole process (trajectory), not only the final answer
3. Regression tests when you change a prompt or model
4. Measuring cost and success rate for each type of task
5. Common failures: calling the wrong tool, endless loops

---

## Part E: Final project (weeks 7–8) 🔗

**Lesson 18: Turn a CV model into a tool**
1. Build an API for a detector and stereo matching with FastAPI
2. Design input/output schemas that an LLM can understand easily
3. Return text results together with an image that shows bounding boxes
4. Reduce latency when the agent calls the tool many times
5. Package everything with Docker

**Lesson 19: An agent that understands images**
1. The LLM controls the detector and stereo model (count objects, measure distance, compare)
2. Put your CV models on an MCP server
3. Combine RAG with technical documents from your field
4. Build a demo UI with Gradio or Streamlit
5. Write convincing demo scenarios

**Lesson 20: Finish and present**
1. A set of test questions and a way to measure accuracy
2. Report latency and cost for each query
3. Write a README with an architecture diagram and a demo video
4. Write a technical blog post in English
5. Self-review: which skills you have reached, and what to prepare for Stage 2
