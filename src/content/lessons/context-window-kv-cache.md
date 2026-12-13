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
<p>How much work does the cache save? Without a cache, step <em>n</em> processes all <em>n</em> tokens again, so generating 1,000 tokens processes about 500,000 token positions in total. With a cache, each step processes only the one new token: about 1,000 in total.</p>
<p>The cache is a trade: we save a lot of compute, but we must keep the cache in GPU memory. That memory is the next problem.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. How big is the KV cache?</h2>
<p>For every token, every layer stores one K vector and one V vector for each KV head:</p>
<p class="note" style="text-align:center"><code>KV bytes = 2 × layers × kv_heads × head_dim × bytes_per_number × tokens × batch</code></p>
<p>The "2" is for K and V. Llama 3 8B has 32 layers, 8 KV heads and a head size of 128. In 16-bit numbers (2 bytes), that is 128 KB per token.</p>
<p>For comparison, the Llama 3 8B weights in 16-bit take about 16 GB. So with a 128K context, the KV cache alone can be as big as the whole model, for just one user. This is why serving long context is expensive.</p>
<h3>Ways to make the cache smaller</h3>
<ul>
  <li><strong>GQA (Grouped-Query Attention):</strong> many query heads share one K/V head. Llama 3 8B has 32 query heads but only 8 KV heads, so the cache is 4× smaller.</li>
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
