---
title: "Context Window, KV Cache and the Cost of Long Context"
description: "What the context window is, how the KV cache makes generation fast, how much memory it needs, and why long context costs more."
date: 2026-12-11
topic: "LLM Basics"
num: 4
tags:
  - "LLM Basics"
readingTime: 15
intro: "Model pages often say \"128K context\". What does that mean, and why is a long prompt slower and more expensive? In this lesson you learn what the context window is, how the <strong>KV cache</strong> makes generation fast, and how to estimate its memory cost."
objectives:
  - "Explain what the context window is and what counts toward it."
  - "Explain what the KV cache stores and why it speeds up generation."
  - "Calculate the KV cache memory for a model."
  - "List the costs of long context: money, memory, speed and quality."
quiz:
  - question: "What counts toward the context window?"
    options:
      - "Only the user's last message"
      - "Only the model's answer"
      - "Everything: system prompt, history, documents, tool results and the answer"
      - "Only the system prompt"
    answer: 2
    explanation: "The context window is the total number of tokens the model works with at once, including the output it writes."
  - question: "Why can the keys and values of earlier tokens be cached?"
    options:
      - "Because of the causal mask, they do not change when new tokens are added"
      - "Because the model has no attention"
      - "Because the cache is stored on disk"
      - "Because all tokens have the same keys"
    answer: 0
    explanation: "An earlier token never looks at later tokens, so its K and V stay the same. We compute them once and reuse them."
  - question: "A model has 32 layers, 8 KV heads, head size 128, and uses 16-bit numbers. How much KV cache does one token need?"
    options:
      - "32 KB"
      - "64 KB"
      - "128 KB"
      - "1 MB"
    answer: 2
    explanation: "2 × 32 × 8 × 128 × 2 bytes = 131,072 bytes = 128 KB per token."
  - question: "What does GQA (Grouped-Query Attention) do?"
    options:
      - "It makes the context window longer for free"
      - "It lets several query heads share one K/V head, so the KV cache is smaller"
      - "It removes the causal mask"
      - "It compresses the prompt text"
    answer: 1
    explanation: "Fewer KV heads means fewer K and V vectors to store for each token."
  - question: "Which is a good way to reduce the cost of a long, repeated system prompt?"
    options:
      - "Send it twice"
      - "Use prompt caching, if the API offers it"
      - "Translate it into Vietnamese"
      - "Use a bigger model"
    answer: 1
    explanation: "Prompt caching reuses the work for a repeated prompt prefix, so it is cheaper and faster."
references:
  - "Pope et al. (2022). <a href=\"https://arxiv.org/abs/2211.05102\">Efficiently Scaling Transformer Inference</a>. Prefill, decode and KV cache costs in detail."
  - "Ainslie et al. (2023). <a href=\"https://arxiv.org/abs/2305.13245\">GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints</a>."
  - "Kwon et al. (2023). <a href=\"https://arxiv.org/abs/2309.06180\">Efficient Memory Management for Large Language Model Serving with PagedAttention</a>. The vLLM paper."
  - "Liu et al. (2023). <a href=\"https://arxiv.org/abs/2307.03172\">Lost in the Middle: How Language Models Use Long Contexts</a>."
  - "Dao et al. (2022). <a href=\"https://arxiv.org/abs/2205.14135\">FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness</a>."
---

<section class="chapter" id="section-1">
<h2>1. The context window</h2>
<p>The <strong>context window</strong> is the maximum number of tokens the model can work with at one time. It includes <em>everything</em>: the system prompt, the chat history, any documents you paste, tool results, and the answer the model is writing.</p>
<p>Early GPT-3 had 2,048 tokens. Today 128K tokens is common, and some models support 1 million or more. For a rough idea, 1,000 English tokens is about 750 words. (Remember from LLM Basics - 1 that Vietnamese uses more tokens for the same text.)</p>
<p class="note">If the input and the answer together are longer than the context window, something must be cut. Usually the API returns an error, or the oldest messages are dropped. The model does not "remember" anything outside the window.</p>
</section>
<section class="chapter" id="section-2">
<h2>2. Two phases: prefill and decode</h2>
<p>When you send a prompt, the model works in two phases:</p>
<ol>
  <li><strong>Prefill:</strong> the model reads the whole prompt at once, in parallel. This decides the <em>time to first token</em>. A long prompt means a longer wait before the answer starts.</li>
  <li><strong>Decode:</strong> the model writes the answer one token at a time (LLM Basics - 2). This decides the <em>tokens per second</em>.</li>
</ol>
</section>
<section class="chapter" id="section-3">
<h2>3. The KV cache</h2>
<p>In attention, every token makes a query (Q), a key (K) and a value (V). A new token compares its Q with the K of all earlier tokens, then takes a weighted mix of their V.</p>
<p>Here is the important point: because of the causal mask, the K and V of old tokens <strong>never change</strong> when new tokens are added. So we can compute them once and save them. This saved memory is the <strong>KV cache</strong>.</p>
<figure class="figure">
  <svg id="kv" viewBox="0 0 640 210" role="img" aria-labelledby="kv-title">
    <title id="kv-title">Without a cache, every step recomputes keys and values for all tokens. With a cache, each step computes only the new token and reuses the stored ones.</title>
    <style>
      #kv .old { fill: var(--accent-soft); stroke: var(--accent); }
      #kv .re { fill: rgba(198, 40, 40, 0.15); stroke: #c62828; }
      #kv .new { fill: rgba(248, 117, 43, 0.18); stroke: var(--highlight); }
      #kv .h { font: 700 14px sans-serif; fill: var(--text); }
      #kv .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #kv .l { font: 12px sans-serif; fill: var(--muted); }
    </style>
    <text class="h" x="10" y="22">Without cache (step 5)</text>
    <rect class="re" x="10" y="34" width="56" height="30" rx="4" /><text class="t" x="38" y="54">The</text>
    <rect class="re" x="70" y="34" width="56" height="30" rx="4" /><text class="t" x="98" y="54">cat</text>
    <rect class="re" x="130" y="34" width="56" height="30" rx="4" /><text class="t" x="158" y="54">sat</text>
    <rect class="re" x="190" y="34" width="56" height="30" rx="4" /><text class="t" x="218" y="54">on</text>
    <rect class="new" x="250" y="34" width="56" height="30" rx="4" /><text class="t" x="278" y="54">the</text>
    <text class="l" x="320" y="54">K, V computed again for all 5 tokens</text>
    <text class="h" x="10" y="112">With KV cache (step 5)</text>
    <rect class="old" x="10" y="124" width="56" height="30" rx="4" /><text class="t" x="38" y="144">The</text>
    <rect class="old" x="70" y="124" width="56" height="30" rx="4" /><text class="t" x="98" y="144">cat</text>
    <rect class="old" x="130" y="124" width="56" height="30" rx="4" /><text class="t" x="158" y="144">sat</text>
    <rect class="old" x="190" y="124" width="56" height="30" rx="4" /><text class="t" x="218" y="144">on</text>
    <rect class="new" x="250" y="124" width="56" height="30" rx="4" /><text class="t" x="278" y="144">the</text>
    <text class="l" x="320" y="144">reuse 4 stored K, V + compute 1 new</text>
    <rect class="re" x="10" y="182" width="14" height="14" rx="2" /><text class="l" x="30" y="194">recomputed</text>
    <rect class="old" x="120" y="182" width="14" height="14" rx="2" /><text class="l" x="140" y="194">read from cache</text>
    <rect class="new" x="260" y="182" width="14" height="14" rx="2" /><text class="l" x="280" y="194">new token</text>
  </svg>
  <figcaption>Figure 1. The KV cache saves the keys and values of earlier tokens.</figcaption>
</figure>
<p>How much work does the cache save? Change the numbers to compare. The count is "token positions processed in all steps together".</p>
<details class="lab">
  <summary>Interactive lab — compare token processing</summary>
<div class="demo" id="work-demo">
  <div class="calc-grid">
    <label>Prompt tokens: <output id="w-p-out"></output><input type="range" id="w-p" min="10" max="2000" step="10" value="500" /></label>
    <label>Answer tokens: <output id="w-a-out"></output><input type="range" id="w-a" min="10" max="1000" step="10" value="200" /></label>
  </div>
  <p class="result" id="work-result" aria-live="polite"></p>
</div>
</details>
<p>The cache is a trade: we save a lot of compute, but we must keep the cache in GPU memory. That memory is the next problem.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. How big is the KV cache?</h2>
<p>For every token, every layer stores one K vector and one V vector for each KV head:</p>
<p class="note" style="text-align:center"><code>KV bytes = 2 × layers × kv_heads × head_dim × bytes_per_number × tokens × batch</code></p>
<p>The "2" is for K and V. Try the presets below. Llama 3 8B has 32 layers, 8 KV heads and a head size of 128. In 16-bit numbers (2 bytes), that is 128 KB per token.</p>
<details class="lab">
  <summary>Interactive lab — KV cache memory calculator</summary>
<div class="demo" id="kv-demo">
  <div class="demo-row" role="group" aria-label="Presets">
    <button class="btn secondary" type="button" data-preset="32,8,128">Llama 3 8B</button>
    <button class="btn secondary" type="button" data-preset="80,8,128">Llama 3 70B</button>
    <button class="btn secondary" type="button" data-preset="32,32,128">8B without GQA</button>
  </div>
  <div class="calc-grid">
    <label>Layers <input type="number" id="kv-layers" min="1" value="32" /></label>
    <label>KV heads <input type="number" id="kv-heads" min="1" value="8" /></label>
    <label>Head size <input type="number" id="kv-dim" min="1" value="128" /></label>
    <label>Number type
      <select id="kv-bytes"><option value="2" selected>16-bit (2 bytes)</option><option value="1">8-bit (1 byte)</option><option value="4">32-bit (4 bytes)</option></select>
    </label>
    <label>Context tokens <input type="number" id="kv-tokens" min="1" value="8192" /></label>
    <label>Batch (users at once) <input type="number" id="kv-batch" min="1" value="1" /></label>
  </div>
  <p class="result" id="kv-result" aria-live="polite"></p>
  <p class="stat" id="kv-per-token"></p>
</div>
</details>
<p>For comparison, the Llama 3 8B weights in 16-bit take about 16 GB. So with a 128K context, the KV cache alone can be as big as the whole model, for just one user. This is why serving long context is expensive.</p>
<h3>Ways to make the cache smaller</h3>
<ul>
  <li><strong>GQA (Grouped-Query Attention):</strong> many query heads share one K/V head. Llama 3 8B has 32 query heads but only 8 KV heads, so the cache is 4× smaller. Click "8B without GQA" above to see the difference.</li>
  <li><strong>Quantized KV cache:</strong> store K and V in 8-bit instead of 16-bit.</li>
  <li><strong>PagedAttention</strong> (used in vLLM): stores the cache in small blocks, like pages in an operating system, so less memory is wasted. You will meet vLLM in Lesson 3.</li>
</ul>
</section>
<section class="chapter" id="section-5">
<h2>5. The cost of long context</h2>
<table>
  <thead><tr><th>Cost</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td>Money</td><td>APIs charge for every input token, in every request. A 50K-token document sent 100 times is 5 million input tokens.</td></tr>
    <tr><td>Memory</td><td>The KV cache grows linearly with the number of tokens.</td></tr>
    <tr><td>Speed</td><td>Prefill attention grows roughly with the <em>square</em> of the prompt length, so the first token comes later. Each decode step also reads the whole cache.</td></tr>
    <tr><td>Quality</td><td>Models often use information at the start and end of a long prompt better than information in the middle ("lost in the middle").</td></tr>
  </tbody>
</table>
<p>Two practical tips: (1) many APIs offer <strong>prompt caching</strong>, which makes a repeated prompt prefix (like a long system prompt) much cheaper and faster; (2) do not paste everything into the prompt. Choosing only the useful parts is exactly what <strong>RAG</strong> does (Part C).</p>
<p>In CV terms: the KV cache is like caching backbone features for earlier video frames so you do not run the backbone again on every frame.</p>
</section>
<section class="chapter" id="section-6">
<h2>Key takeaways</h2>
<ul>
  <li>The <strong>context window</strong> is the token limit for input + output together.</li>
  <li><strong>Prefill</strong> reads the prompt in parallel; <strong>decode</strong> writes one token at a time.</li>
  <li>The <strong>KV cache</strong> stores the keys and values of earlier tokens, so each step only computes the new token.</li>
  <li>KV memory = 2 × layers × KV heads × head size × bytes × tokens × batch. It can be as large as the model itself.</li>
  <li>Long context costs money, memory, speed, and sometimes quality. Use prompt caching and RAG.</li>
</ul>
</section>
<script>
const fmt = (n) => n.toLocaleString("en-US");
function formatBytes(b) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (b >= 1024 && i < units.length - 1) { b /= 1024; i++; }
  return `${b.toFixed(b < 10 && i > 0 ? 2 : 0)} ${units[i]}`;
}
// ---- Demo 1: work with and without the KV cache ----
const wp = document.getElementById("w-p"), wa = document.getElementById("w-a");
function renderWork() {
  const p = Number(wp.value), a = Number(wa.value);
  document.getElementById("w-p-out").textContent = fmt(p);
  document.getElementById("w-a-out").textContent = fmt(a);
  // Step i (0-based) needs p + i positions without a cache; with a cache: p once, then 1 per step.
  const without = a * p + (a * (a - 1)) / 2;
  const withCache = p + (a - 1);
  document.getElementById("work-result").textContent =
    `Without cache: ${fmt(without)} positions · With cache: ${fmt(withCache)} positions · about ${Math.round(without / withCache)}× less work`;
}
[wp, wa].forEach((el) => el.addEventListener("input", renderWork));
renderWork();
// ---- Demo 2: KV cache size calculator ----
const ids = ["layers", "heads", "dim", "bytes", "tokens", "batch"];
const kvInputs = ids.map((id) => document.getElementById(`kv-${id}`));
function renderKv() {
  const [layers, heads, dim, bytes, tokens, batch] = kvInputs.map((el) => Math.max(0, Number(el.value) || 0));
  const perToken = 2 * layers * heads * dim * bytes;
  const total = perToken * tokens * batch;
  document.getElementById("kv-result").textContent = `KV cache: ${formatBytes(total)}`;
  document.getElementById("kv-per-token").textContent =
    `${formatBytes(perToken)} per token × ${fmt(tokens)} tokens × ${fmt(batch)} in batch. At 128K tokens one user needs ${formatBytes(perToken * 131072)}.`;
}
kvInputs.forEach((el) => el.addEventListener("input", renderKv));
document.querySelectorAll("[data-preset]").forEach((btn) =>
  btn.addEventListener("click", () => {
    const [l, h, d] = btn.dataset.preset.split(",");
    kvInputs[0].value = l; kvInputs[1].value = h; kvInputs[2].value = d;
    renderKv();
  })
);
renderKv();
</script>
