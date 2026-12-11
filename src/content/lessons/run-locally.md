---
title: "Running Models on Your Own Machine with Ollama and llama.cpp"
description: "How to run open LLMs locally with Ollama and llama.cpp, what GGUF and quantization are, and how to estimate memory and speed."
date: 2026-12-11
topic: "LLM Basics"
num: 12
tags:
  - "LLM Basics"
readingTime: 20
intro: "You can run a good LLM on a laptop or a single gaming GPU. Two tools make this easy: <strong>llama.cpp</strong>, a fast inference engine, and <strong>Ollama</strong>, a friendly tool built on top of the same ideas. This lesson shows how to start, what <strong>quantization</strong> does, and how to estimate if a model will fit and how fast it will be."
objectives:
  - "Run a model with Ollama and call it from code."
  - "Run a GGUF model with llama.cpp and use its server."
  - "Explain quantization and choose a quantization level."
  - "Estimate memory use and the maximum generation speed."
quiz:
  - question: "What is a GGUF file?"
    options:
      - "A Python package"
      - "A single file with (usually quantized) weights, tokenizer and chat template, used by llama.cpp and Ollama"
      - "A type of GPU"
      - "A training dataset"
    answer: 1
    explanation: "GGUF packs everything llama.cpp needs to run the model into one file."
  - question: "About how much memory do the weights of a 7B model need at 16 bits?"
    options:
      - "About 1 GB"
      - "About 3.5 GB"
      - "About 14 GB"
      - "About 70 GB"
    answer: 2
    explanation: "7 billion × 2 bytes ≈ 14 GB. At about 4.9 bits it is around 4.3 GB."
  - question: "What usually limits the speed of generating tokens on one GPU?"
    options:
      - "The size of the prompt text file"
      - "Memory bandwidth: all weights must be read for every token"
      - "The internet connection"
      - "The number of CPU cores only"
    answer: 1
    explanation: "Decoding reads all the weights once per token, so speed ≈ bandwidth ÷ weight size."
  - question: "You have 24 GB of GPU memory. Which is often the better choice?"
    options:
      - "A 7B model at 16 bits"
      - "A bigger model (e.g. 14B–32B) at about 4 bits"
      - "A 1B model at 32 bits"
      - "Any model, it does not matter"
    answer: 1
    explanation: "A bigger model at 4 bits is often better than a smaller model at 16 bits in the same memory."
  - question: "What does the llama.cpp option -ngl control?"
    options:
      - "The number of tokens to generate"
      - "How many layers are placed on the GPU"
      - "The temperature"
      - "The number of users"
    answer: 1
    explanation: "Layers on the GPU run fast; layers left on the CPU are slower. -ngl 99 means 'all layers'."
references:
  - "<a href=\"https://github.com/ggml-org/llama.cpp\">llama.cpp on GitHub</a>, including the <code>llama-server</code> docs."
  - "<a href=\"https://github.com/ollama/ollama\">Ollama on GitHub</a> and its <a href=\"https://github.com/ollama/ollama/blob/main/docs/openai.md\">OpenAI compatibility</a> notes."
  - "<a href=\"https://github.com/ggml-org/ggml/blob/master/docs/gguf.md\">GGUF file format specification</a>."
  - "Dettmers &amp; Zettlemoyer (2023). <a href=\"https://arxiv.org/abs/2212.09720\">The case for 4-bit precision: k-bit Inference Scaling Laws</a>."
---

      <section class="chapter" id="section-1">
      <h2>1. Ollama: the quick start</h2>
      <p>Ollama downloads models, manages them, and runs a local server. After installing it from ollama.com:</p>
<pre class="output"><code># chat in the terminal (downloads the model the first time)
ollama run qwen2.5:7b
<span></span>
# list your downloaded models
ollama list
<span></span>
# call the local REST API (port 11434)
curl http://localhost:11434/api/generate -d '{
  "model": "qwen2.5:7b",
  "prompt": "Explain the KV cache in one sentence.",
  "stream": false
}'</code></pre>
      <p>Ollama also offers an <strong>OpenAI-compatible</strong> endpoint, so the same Python code you saw in LLM Basics - 7 works with a local model:</p>
<pre class="output"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # key is not checked
reply = client.chat.completions.create(
    model="qwen2.5:7b",
    messages=[{"role": "user", "content": "Xin chào! Hãy giới thiệu ngắn về bạn."}],
)
print(reply.choices[0].message.content)</code></pre>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. llama.cpp: more control</h2>
      <p>llama.cpp is a C/C++ engine that runs models on CPUs, NVIDIA and AMD GPUs, and Apple Silicon. It uses <strong>GGUF</strong> files: one file that holds the (usually quantized) weights, the tokenizer and the chat template.</p>
<pre class="output"><code># one-off generation from a local GGUF file
llama-cli -m qwen2.5-7b-instruct-q4_k_m.gguf -p "Hello" -n 128
<span></span>
# OpenAI-compatible server on port 8080; download from Hugging Face,
# put all layers on the GPU (-ngl 99), 8K context (-c 8192)
llama-server -hf Qwen/Qwen2.5-7B-Instruct-GGUF:Q4_K_M -ngl 99 -c 8192 --port 8080</code></pre>
      <p>The <code>-ngl</code> option sets how many layers go to the GPU. If the model does not fit in GPU memory, put some layers on the GPU and keep the rest on the CPU. It works, but it is much slower.</p>
      <table>
        <thead><tr><th></th><th>Ollama</th><th>llama.cpp</th></tr></thead>
        <tbody>
          <tr><td>Setup</td><td>Very easy, one command</td><td>Easy, more options</td></tr>
          <tr><td>Models</td><td>Its own library, plus GGUF imports</td><td>Any GGUF file</td></tr>
          <tr><td>Control</td><td>Sensible defaults</td><td>Every setting available</td></tr>
          <tr><td>Best for</td><td>Trying models, personal tools</td><td>Tuning speed and memory, embedding in apps</td></tr>
        </tbody>
      </table>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Quantization</h2>
      <p>A 7B model in 16-bit numbers needs about 14 GB just for the weights. <strong>Quantization</strong> stores the weights with fewer bits, for example 4 bits, so the model becomes about 3–4× smaller and faster to read from memory. Common GGUF types:</p>
      <table>
        <thead><tr><th>Type</th><th>Bits per weight (about)</th><th>Quality</th></tr></thead>
        <tbody>
          <tr><td>F16</td><td>16</td><td>Original</td></tr>
          <tr><td>Q8_0</td><td>8.5</td><td>Almost the same as original</td></tr>
          <tr><td>Q5_K_M</td><td>5.7</td><td>Very close</td></tr>
          <tr><td>Q4_K_M</td><td>4.9</td><td>Small loss; the usual default</td></tr>
          <tr><td>Q3_K_M</td><td>3.9</td><td>Noticeable loss</td></tr>
        </tbody>
      </table>
      <p>A useful rule: a <em>bigger model at 4 bits</em> is often better than a <em>smaller model at 16 bits</em> using the same memory. Below about 4 bits, quality drops faster.</p>
      <p>CV comparison: this is the same idea as INT8 quantization of a detector with TensorRT: smaller and faster, with a small accuracy cost that you should measure on your own data.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Will it fit, and how fast will it be?</h2>
      <p><strong>Memory</strong> ≈ weights (parameters × bits ÷ 8) + KV cache (LLM Basics - 4) + about 0.5–1 GB extra.</p>
      <p><strong>Speed:</strong> writing each token needs to read all the weights from memory once. So generation speed is usually limited by <em>memory bandwidth</em>, not by compute:</p>
      <p class="note" style="text-align:center"><code>max tokens per second ≈ memory bandwidth ÷ size of the weights</code></p>
      <p>This is an upper limit; real speed is often 50–80% of it. For Mixture-of-Experts models, use the size of the <em>active</em> weights for speed, but the total size for memory.</p>
      <details class="lab">
        <summary>Interactive lab — will it fit and how fast?</summary>
      <div class="demo" id="fit-demo">
        <div class="demo-row" role="group" aria-label="Hardware presets">
          <button class="btn secondary" type="button" data-hw="60,32">Laptop CPU, 32 GB RAM</button>
          <button class="btn secondary" type="button" data-hw="272,8">RTX 4060, 8 GB</button>
          <button class="btn secondary" type="button" data-hw="1008,24">RTX 4090, 24 GB</button>
          <button class="btn secondary" type="button" data-hw="273,48">Mac M4 Pro, 48 GB</button>
        </div>
        <div class="calc-grid">
          <label>Parameters (billions) <input type="number" id="fit-params" min="0.5" step="0.5" value="7" /></label>
          <label>Quantization
            <select id="fit-bits"><option value="16">F16 (16 bits)</option><option value="8.5">Q8_0 (~8.5)</option><option value="5.7">Q5_K_M (~5.7)</option><option value="4.9" selected>Q4_K_M (~4.9)</option><option value="3.9">Q3_K_M (~3.9)</option></select>
          </label>
          <label>KV cache (GB) <input type="number" id="fit-kv" min="0" step="0.25" value="0.5" /></label>
          <label>Memory available (GB) <input type="number" id="fit-mem" min="1" value="24" /></label>
          <label>Memory bandwidth (GB/s) <input type="number" id="fit-bw" min="1" value="1008" /></label>
        </div>
        <p class="result" id="fit-result" aria-live="polite"></p>
        <p class="stat" id="fit-detail"></p>
      </div>
      </details>
      </section>
      <section class="chapter" id="section-5">
      <h2>Key takeaways</h2>
      <ul>
        <li><strong>Ollama</strong> is the easiest way to run local models; <strong>llama.cpp</strong> gives full control. Both offer an OpenAI-compatible API.</li>
        <li><strong>GGUF</strong> files hold quantized weights, tokenizer and chat template in one file.</li>
        <li><strong>Q4_K_M</strong> is a good default: about 3–4× smaller than 16-bit with a small quality loss.</li>
        <li>Memory ≈ weights + KV cache + extra; speed is limited by memory bandwidth ÷ weight size.</li>
      </ul>
      </section>
<script>
// ---- Fit and speed estimator ----
const ids = ["params", "bits", "kv", "mem", "bw"];
const els = Object.fromEntries(ids.map((id) => [id, document.getElementById(`fit-${id}`)]));
function renderFit() {
  const v = Object.fromEntries(ids.map((id) => [id, Math.max(0, Number(els[id].value) || 0)]));
  const weights = (v.params * v.bits) / 8; // GB (1e9 bytes)
  const total = weights + v.kv + 0.75;
  const speed = weights > 0 ? v.bw / weights : 0;
  const fits = total <= v.mem;
  document.getElementById("fit-result").textContent =
    `${fits ? "Fits" : "Does not fit"}: needs about ${total.toFixed(1)} GB of ${v.mem} GB · max speed about ${speed.toFixed(0)} tokens/s`;
  document.getElementById("fit-detail").textContent =
    `Weights ${weights.toFixed(1)} GB + KV cache ${v.kv} GB + ~0.75 GB extra. Real speed is often 50–80% of the maximum` +
    (fits ? "." : ". Try a smaller quantization, a smaller model, or put only some layers on the GPU (much slower).");
}
ids.forEach((id) => els[id].addEventListener("input", renderFit));
document.querySelectorAll("[data-hw]").forEach((b) => b.addEventListener("click", () => {
  const [bw, mem] = b.dataset.hw.split(",");
  els.bw.value = bw; els.mem.value = mem; renderFit();
}));
renderFit();
</script>
