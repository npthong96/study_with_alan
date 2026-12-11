---
title: "An Introduction to vLLM and Serving Ideas"
description: "How LLM servers handle many users at once: continuous batching, PagedAttention, prefix caching, tensor parallelism and speculative decoding, with vLLM as the example."
date: 2026-12-11
topic: "LLM Basics"
num: 13
tags:
  - "LLM Basics"
readingTime: 20
intro: "Ollama is great for one person. But what if 100 people use your app at the same time? Then you need an <strong>inference server</strong> built for many users, like <strong>vLLM</strong>. This lesson explains the main ideas that make these servers fast, and how to start vLLM."
objectives:
  - "Explain why serving many users is different from running a model for yourself."
  - "Explain continuous batching and why it beats static batching."
  - "Describe PagedAttention, prefix caching, tensor parallelism and speculative decoding."
  - "Start a vLLM server and call it with the OpenAI client."
quiz:
  - question: "Why does batching many users make serving cheaper?"
    options:
      - "It makes the model smaller"
      - "The weights are read from memory once and used to make a token for every user in the batch"
      - "It skips the KV cache"
      - "It lowers the temperature"
    answer: 1
    explanation: "Decoding is limited by reading weights. Sharing one read across many users cuts the cost per token."
  - question: "What is the main problem with static batching?"
    options:
      - "It cannot run on GPUs"
      - "Finished requests leave empty slots while the longest request in the batch is still running"
      - "It changes the model's answers"
      - "It only supports one user"
    answer: 1
    explanation: "The whole group waits for the longest answer, so slots sit idle."
  - question: "What does PagedAttention do?"
    options:
      - "It splits the prompt into pages of text"
      - "It stores the KV cache in small fixed-size blocks to avoid wasting memory"
      - "It translates the output"
      - "It removes the causal mask"
    answer: 1
    explanation: "Small blocks avoid reserving memory for the maximum length, so more requests fit at once."
  - question: "In speculative decoding, what does the small draft model do?"
    options:
      - "It replaces the big model completely"
      - "It guesses a few tokens that the big model then checks in one pass"
      - "It trains the big model"
      - "It compresses the KV cache"
    answer: 1
    explanation: "The big model verifies several guessed tokens at once and keeps the ones it agrees with, so output quality stays the same."
  - question: "Which tool is the usual choice for serving many users on NVIDIA GPUs?"
    options:
      - "Ollama"
      - "vLLM"
      - "A text editor"
      - "GGUF"
    answer: 1
    explanation: "vLLM is built for high throughput with continuous batching and PagedAttention."
references:
  - "Kwon et al. (2023). <a href=\"https://arxiv.org/abs/2309.06180\">Efficient Memory Management for Large Language Model Serving with PagedAttention</a>. The vLLM paper."
  - "Yu et al. (2022). <a href=\"https://www.usenix.org/conference/osdi22/presentation/yu\">Orca: A Distributed Serving System for Transformer-Based Generative Models</a>. Iteration-level (continuous) batching."
  - "Leviathan, Kalman &amp; Matias (2023). <a href=\"https://arxiv.org/abs/2211.17192\">Fast Inference from Transformers via Speculative Decoding</a>."
  - "Zheng et al. (2023). <a href=\"https://arxiv.org/abs/2312.07104\">SGLang: Efficient Execution of Structured Language Model Programs</a>."
  - "<a href=\"https://docs.vllm.ai\">vLLM documentation</a>."
---

      <section class="chapter" id="section-1">
      <h2>1. Why batching matters</h2>
      <p>Remember from LLM Basics - 12: writing one token means reading all the weights from memory. If you serve one user, the GPU reads 14 GB of weights to make one token, and most of its compute power sits idle.</p>
      <p>If you serve 32 users together in a <strong>batch</strong>, the GPU reads the weights once and makes 32 tokens, one for each user. The cost per token falls a lot. So batching is the key to serving cheaply. The question is <em>how</em> to batch.</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Static vs. continuous batching</h2>
      <ul>
        <li><strong>Static batching:</strong> collect a group of requests, run them together until <em>all</em> are finished, then start the next group. Short answers finish early, and their slot stays empty while the longest answer finishes.</li>
        <li><strong>Continuous batching</strong> (also called in-flight or iteration-level batching): after every token step, finished requests leave and waiting requests join right away. Slots are almost never empty.</li>
      </ul>
      <p>The lab runs 8 requests of different lengths on a GPU with 4 slots. Each cell is one token step for one slot.</p>
      <details class="lab">
        <summary>Interactive lab — static vs. continuous batching</summary>
      <div class="demo" id="batch-demo">
        <div class="demo-row" role="group" aria-label="Batching mode">
          <button class="btn" type="button" data-mode="static">Static batching</button>
          <button class="btn secondary" type="button" data-mode="continuous">Continuous batching</button>
          <button class="btn secondary" type="button" id="b-shuffle">New random lengths</button>
        </div>
        <div class="timeline" id="b-grid" aria-label="Timeline of GPU slots"></div>
        <p class="result" id="b-result" aria-live="polite"></p>
        <p class="stat" id="b-legend"></p>
      </div>
      </details>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Other key ideas</h2>
      <h3>PagedAttention</h3>
      <p>The KV cache of each request grows token by token, and nobody knows the final length in advance. Older servers reserved one big block per request for the maximum length, which wasted a lot of memory. <strong>PagedAttention</strong>, the main idea of vLLM, stores the KV cache in small fixed-size blocks, like memory pages in an operating system. Little memory is wasted, so many more requests fit in one batch.</p>
      <h3>Prefix caching</h3>
      <p>Many requests start with the same text, for example the same long system prompt. With <strong>prefix caching</strong>, the server keeps the KV cache of that shared start and reuses it, so the prefill (LLM Basics - 4) is done only once.</p>
      <h3>Tensor parallelism</h3>
      <p>If a model is too big for one GPU, <strong>tensor parallelism</strong> splits every layer across several GPUs. They work on the same token together and share results after each layer. This needs fast links between the GPUs.</p>
      <h3>Speculative decoding</h3>
      <p>A small, fast "draft" model guesses the next few tokens. The big model then checks all of them in <em>one</em> forward pass (like training, LLM Basics - 2) and keeps the ones that match its own choice. When the guesses are often right, you get several tokens for the price of one big step, with the same output quality.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Starting vLLM</h2>
<pre class="output"><code>pip install vllm
<span></span>
# OpenAI-compatible server on port 8000
vllm serve Qwen/Qwen2.5-7B-Instruct --max-model-len 8192 --gpu-memory-utilization 0.90
<span></span>
# a bigger model split over 2 GPUs
vllm serve Qwen/Qwen2.5-32B-Instruct-AWQ --tensor-parallel-size 2</code></pre>
<pre class="output"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:8000/v1", api_key="none")
reply = client.chat.completions.create(
    model="Qwen/Qwen2.5-7B-Instruct",
    messages=[{"role": "user", "content": "What is continuous batching?"}],
)
print(reply.choices[0].message.content)</code></pre>
      <p><code>--gpu-memory-utilization</code> tells vLLM how much GPU memory it may take. It loads the weights, then uses the remaining memory for the KV cache blocks. More free memory means more users at once.</p>
      <h3>Which tool when?</h3>
      <table>
        <thead><tr><th>Tool</th><th>Best for</th></tr></thead>
        <tbody>
          <tr><td>Ollama / llama.cpp</td><td>One user, laptops, CPUs and Apple Silicon, quick tests</td></tr>
          <tr><td>vLLM</td><td>Many users on NVIDIA/AMD GPUs; high throughput</td></tr>
          <tr><td>SGLang</td><td>Similar goals to vLLM, strong at prefix reuse and complex prompts</td></tr>
          <tr><td>TensorRT-LLM</td><td>Maximum speed on NVIDIA, more setup work</td></tr>
        </tbody>
      </table>
      <p>CV comparison: you may know NVIDIA Triton or TensorRT for detectors. The ideas are similar (batching, using the GPU fully), but LLM requests have very different lengths and keep growing, which is why continuous batching and paged memory matter so much.</p>
      </section>
      <section class="chapter" id="section-5">
      <h2>Key takeaways</h2>
      <ul>
        <li>Batching makes serving cheap: the weights are read once for many users.</li>
        <li><strong>Continuous batching</strong> lets requests join and leave at every step, so GPU slots stay busy.</li>
        <li><strong>PagedAttention</strong> stores the KV cache in small blocks, so more requests fit.</li>
        <li><strong>Prefix caching</strong>, <strong>tensor parallelism</strong> and <strong>speculative decoding</strong> cut repeated work, fit bigger models and speed up decoding.</li>
        <li><code>vllm serve &lt;model&gt;</code> gives you an OpenAI-compatible server.</li>
      </ul>
      </section>
<script>
// ---- Batching simulator ----
const SLOTS = 4;
let lengths = [8, 3, 5, 2, 7, 4, 6, 3];
let mode = "static";
const colors = ["#164e43", "#b45309", "#1d4ed8", "#7c3aed", "#be123c", "#0f766e", "#a16207", "#4d7c0f"];
function simulate() {
  const grid = Array.from({ length: SLOTS }, () => []); // grid[slot][step] = request index or null
  if (mode === "static") {
    for (let start = 0; start < lengths.length; start += SLOTS) {
      const group = lengths.slice(start, start + SLOTS);
      const steps = Math.max(...group);
      for (let s = 0; s < SLOTS; s++)
        for (let t = 0; t < steps; t++) grid[s].push(t < (group[s] || 0) ? start + s : null);
    }
  } else {
    const queue = lengths.map((len, i) => ({ i, left: len }));
    const active = Array(SLOTS).fill(null);
    while (queue.length || active.some(Boolean)) {
      for (let s = 0; s < SLOTS; s++) if (!active[s] && queue.length) active[s] = queue.shift();
      for (let s = 0; s < SLOTS; s++) {
        if (active[s]) { grid[s].push(active[s].i); if (--active[s].left === 0) active[s] = null; }
        else grid[s].push(null);
      }
    }
  }
  return grid;
}
function render() {
  const grid = simulate();
  const steps = grid[0].length;
  const used = lengths.reduce((a, b) => a + b, 0);
  document.getElementById("b-grid").innerHTML = grid.map((row, s) =>
    `<div class="tl-row"><span class="tl-label">slot ${s + 1}</span>${row.map((r) =>
      r === null ? `<span class="tl-cell empty" title="idle"></span>`
                 : `<span class="tl-cell" style="background:${colors[r]}" title="request ${r + 1}"></span>`).join("")}</div>`).join("");
  document.getElementById("b-result").textContent =
    `${mode === "static" ? "Static" : "Continuous"}: all 8 requests done after ${steps} steps · GPU slots busy ${Math.round((used / (steps * SLOTS)) * 100)}% of the time`;
  document.getElementById("b-legend").textContent =
    `Request lengths (tokens): ${lengths.map((l, i) => `#${i + 1}=${l}`).join(", ")}. Empty cells are idle slots.`;
  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.classList.toggle("secondary", b.dataset.mode !== mode);
    b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
  });
}
document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mode; render(); }));
document.getElementById("b-shuffle").addEventListener("click", () => {
  lengths = lengths.map(() => 1 + Math.floor(Math.random() * 9));
  render();
});
render();
</script>
