---
title: "Measuring Cost per Token, Latency and Throughput"
description: "How to calculate LLM cost for APIs and self-hosting, how to measure time to first token, time per token and throughput, and why percentiles matter."
date: 2026-12-11
topic: "LLM Basics"
num: 14
tags:
  - "LLM Basics"
readingTime: 20
intro: "Before you choose a model or a server, you need numbers: how much will it cost per month, how long will users wait, and how many requests can it handle? This lesson gives you the formulas, the right words (TTFT, TPOT, p95) and a small script to measure them yourself."
objectives:
  - "Estimate monthly cost for an API and for self-hosting."
  - "Define TTFT, TPOT, end-to-end latency and throughput."
  - "Explain why you report percentiles (p50, p95) instead of the average."
  - "Measure latency with a short streaming script."
quiz:
  - question: "A request has 1,000 input and 200 output tokens. Prices are $1 / 1M input and $4 / 1M output. What is the cost?"
    options:
      - "$0.0008"
      - "$0.0018"
      - "$0.0050"
      - "$1.80"
    answer: 1
    explanation: "1,000 × $1/1M = $0.001, plus 200 × $4/1M = $0.0008. Total $0.0018."
  - question: "What does TTFT measure?"
    options:
      - "Total tokens per second for all users"
      - "The time from sending a request until the first token arrives"
      - "The number of tokens in the answer"
      - "The price per token"
    answer: 1
    explanation: "Time to first token: mostly queue time plus prefill. It is what users feel first when streaming."
  - question: "Why report p95 latency, not only the average?"
    options:
      - "The average is always too high"
      - "A long tail of slow requests is hidden by the average"
      - "p95 is easier to compute"
      - "Users only care about the fastest requests"
    answer: 1
    explanation: "Most requests can be fast while 5% are very slow. p95 and p99 show the slow experience."
  - question: "Your own GPU is busy only 20% of the time. What happens to your cost per token?"
    options:
      - "It stays the same"
      - "It is much higher, because you pay for the idle hours too"
      - "It becomes zero"
      - "It is lower than any API"
    answer: 1
    explanation: "You pay per hour, so low use spreads the cost over few tokens."
  - question: "What usually happens when you increase the batch size on a server?"
    options:
      - "Throughput goes up, but each user's tokens can come a little slower"
      - "Both throughput and per-user speed always go down"
      - "Nothing changes"
      - "The model becomes more accurate"
    answer: 0
    explanation: "Bigger batches use the GPU better (more total tokens/s) but each step takes a bit longer for each user."
references:
  - "NVIDIA Technical Blog. <a href=\"https://developer.nvidia.com/blog/llm-benchmarking-fundamental-concepts/\">LLM Inference Benchmarking: Fundamental Concepts</a>."
  - "vLLM. <a href=\"https://docs.vllm.ai\">Documentation</a>, including the benchmarking tools."
  - "OpenAI. <a href=\"https://platform.openai.com/docs/guides/batch\">Batch API guide</a>."
  - "Dean &amp; Barroso (2013). <a href=\"https://doi.org/10.1145/2408776.2408794\">The Tail at Scale</a>. Why tail latency matters."
---

      <section class="chapter" id="section-1">
      <h2>1. Cost with an API</h2>
      <p>APIs charge per million tokens, with different prices for input and output. Output tokens usually cost several times more than input tokens.</p>
      <p class="note" style="text-align:center"><code>cost per request = input tokens × input price + output tokens × output price</code></p>
      <p>Two common discounts:</p>
      <ul>
        <li><strong>Prompt caching:</strong> a repeated prompt prefix costs much less (LLM Basics - 4).</li>
        <li><strong>Batch APIs:</strong> if you can wait (for example up to 24 hours), several providers offer about 50% off for jobs sent in a batch.</li>
      </ul>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Cost when you host the model</h2>
      <p>With your own GPU, you pay per hour, whether the GPU is busy or not:</p>
      <p class="note" style="text-align:center"><code>cost per 1M tokens = GPU price per hour ÷ (tokens per second × 3600) × 1,000,000</code></p>
      <p>The key number is the <strong>throughput you really reach</strong>, which depends on batching (LLM Basics - 13) and on how busy the server is. A GPU that is busy 20% of the day makes every token 5× more expensive than a GPU that is always busy. Self-hosting usually wins only at high, steady volume, or when data rules require it.</p>
      <details class="lab">
        <summary>Interactive lab — monthly cost: API vs. own GPU</summary>
      <div class="demo" id="cost-demo">
        <div class="calc-grid">
          <label>Requests per day <input type="number" id="c-req" min="0" value="5000" /></label>
          <label>Input tokens per request <input type="number" id="c-in" min="0" value="1500" /></label>
          <label>Output tokens per request <input type="number" id="c-out" min="0" value="300" /></label>
          <label>Cached share of input: <output id="c-cache-out"></output><input type="range" id="c-cache" min="0" max="0.9" step="0.1" value="0.5" /></label>
          <label>API input price ($ / 1M) <input type="number" id="c-pin" min="0" step="0.05" value="0.4" /></label>
          <label>API output price ($ / 1M) <input type="number" id="c-pout" min="0" step="0.1" value="1.6" /></label>
          <label>Cached input discount: <output id="c-disc-out"></output><input type="range" id="c-disc" min="0" max="0.9" step="0.05" value="0.75" /></label>
          <label>GPU price ($ / hour) <input type="number" id="c-gpu" min="0" step="0.1" value="1.5" /></label>
        </div>
        <p class="result" id="c-result" aria-live="polite"></p>
        <p class="stat" id="c-detail"></p>
        <p class="stat">All prices are example values. Check current prices before you decide.</p>
      </div>
      </details>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Latency words</h2>
      <table>
        <thead><tr><th>Term</th><th>Meaning</th></tr></thead>
        <tbody>
          <tr><td>TTFT</td><td><em>Time to first token</em>: from sending the request to receiving the first token. Mostly queue time + prefill. Users feel this most when you stream.</td></tr>
          <tr><td>TPOT</td><td><em>Time per output token</em> (also called inter-token latency): the average gap between tokens during decoding.</td></tr>
          <tr><td>End-to-end</td><td>Total time for the full answer ≈ TTFT + TPOT × (output tokens − 1).</td></tr>
          <tr><td>Throughput</td><td>Tokens (or requests) per second for <em>all</em> users together. This decides cost.</td></tr>
        </tbody>
      </table>
      <p>Latency and throughput pull against each other: larger batches give more total throughput but make each user's tokens a little slower. When you test a server, try several levels of concurrency (1, 4, 16, 64 users) and look at both numbers.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Use percentiles, not the average</h2>
      <p>Latency has a long tail: most requests are fast, a few are very slow (long prompts, busy moments, retries). The average hides this. Report <strong>p50</strong> (the median, a typical request), <strong>p95</strong> and <strong>p99</strong> (the slow ones that make users complain).</p>
      <p>CV comparison: this is the same as measuring a detector in production. "30 FPS on average" is not enough if 5% of frames take 200 ms.</p>
      <details class="lab">
        <summary>Interactive lab — average vs. percentiles</summary>
      <div class="demo" id="pct-demo">
        <div class="calc-grid">
          <label>Typical latency (s): <output id="p-med-out"></output><input type="range" id="p-med" min="0.5" max="5" step="0.1" value="1.5" /></label>
          <label>Tail heaviness: <output id="p-tail-out"></output><input type="range" id="p-tail" min="0.1" max="1.2" step="0.05" value="0.5" /></label>
        </div>
        <div class="demo-row"><button class="btn" type="button" id="p-run">Simulate 1,000 requests</button></div>
        <p class="result" id="p-result" aria-live="polite"></p>
        <div class="bars" id="p-bars"></div>
      </div>
      </details>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Measure it yourself</h2>
      <p>This script streams one answer and measures TTFT, total time and decode speed. Run it many times (and with several users at once) to get percentiles. It works with any OpenAI-compatible server: an API, Ollama, llama.cpp or vLLM.</p>
<pre class="output"><code>import time
from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:8000/v1", api_key="none")
start = time.perf_counter()
first, chunks = None, 0
stream = client.chat.completions.create(
    model="Qwen/Qwen2.5-7B-Instruct",
    messages=[{"role": "user", "content": "Explain the KV cache in 5 sentences."}],
    max_tokens=300,
    stream=True,
)
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        if first is None:
            first = time.perf_counter()
        chunks += 1
end = time.perf_counter()
print(f"TTFT {first - start:.2f}s | total {end - start:.2f}s | "
      f"~{(chunks - 1) / (end - first):.1f} chunks/s (a chunk is usually ~1 token)")</code></pre>
      <p>For serious tests, servers like vLLM include benchmark tools that send many requests at different rates and report TTFT, TPOT and throughput percentiles.</p>
      </section>
      <section class="chapter" id="section-6">
      <h2>Key takeaways</h2>
      <ul>
        <li>API cost = input tokens × input price + output tokens × output price; caching and batch APIs cut it.</li>
        <li>Self-hosted cost depends on GPU price ÷ the throughput you <em>really</em> reach.</li>
        <li><strong>TTFT</strong> is the wait before the first token; <strong>TPOT</strong> is the gap between tokens; <strong>throughput</strong> is total tokens per second.</li>
        <li>Report <strong>p50 / p95 / p99</strong>, not the average, and test at several concurrency levels.</li>
      </ul>
      </section>
<script>
// ---- Demo 1: cost ----
const cIds = ["req", "in", "out", "cache", "pin", "pout", "disc", "gpu"];
const c = Object.fromEntries(cIds.map((id) => [id, document.getElementById(`c-${id}`)]));
const money = (x) => `$${x.toLocaleString("en-US", { maximumFractionDigits: x < 10 ? 2 : 0 })}`;
function renderCost() {
  const v = Object.fromEntries(cIds.map((id) => [id, Math.max(0, Number(c[id].value) || 0)]));
  document.getElementById("c-cache-out").textContent = `${Math.round(v.cache * 100)}%`;
  document.getElementById("c-disc-out").textContent = `${Math.round(v.disc * 100)}% off`;
  const inputCost = v.in * ((1 - v.cache) * v.pin + v.cache * v.pin * (1 - v.disc)) / 1e6;
  const outputCost = (v.out * v.pout) / 1e6;
  const perReq = inputCost + outputCost;
  const month = perReq * v.req * 30;
  const gpuMonth = v.gpu * 24 * 30;
  const tokensPerSecNeeded = (v.req * (v.in + v.out)) / 86400;
  document.getElementById("c-result").textContent =
    `API: ${money(month)} / month (${money(perReq * 1000)} per 1,000 requests) · one GPU always on: ${money(gpuMonth)} / month`;
  document.getElementById("c-detail").textContent =
    `Your traffic is about ${tokensPerSecNeeded.toFixed(0)} tokens/s on average (input + output). ` +
    (gpuMonth < month ? "At this volume, self-hosting may be cheaper, if one GPU can handle the traffic and quality is good enough."
                      : `The API is cheaper here. A GPU only pays off above about ${(Math.ceil((gpuMonth / (perReq * 30)) / 100) * 100).toLocaleString("en-US")} requests per day.`);
}
cIds.forEach((id) => c[id].addEventListener("input", renderCost));
renderCost();
// ---- Demo 2: percentiles of simulated latencies (log-normal) ----
const med = document.getElementById("p-med"), tail = document.getElementById("p-tail");
function gauss() {
  let u = 0; while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}
function labels() {
  document.getElementById("p-med-out").textContent = med.value;
  document.getElementById("p-tail-out").textContent = tail.value;
}
function runPct() {
  const m = Number(med.value), s = Number(tail.value);
  const xs = Array.from({ length: 1000 }, () => m * Math.exp(s * gauss())).sort((a, b) => a - b);
  const pct = (q) => xs[Math.min(xs.length - 1, Math.floor(q * xs.length))];
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const rows = [["mean", mean], ["p50", pct(0.5)], ["p95", pct(0.95)], ["p99", pct(0.99)], ["max", xs[xs.length - 1]]];
  const top = rows[rows.length - 1][1];
  document.getElementById("p-result").textContent = `p95 is ${(pct(0.95) / pct(0.5)).toFixed(1)}× the median.`;
  document.getElementById("p-bars").innerHTML = rows.map(([name, val]) => `
    <div class="bar-row"><span class="bar-label">${name}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${((val / top) * 100).toFixed(1)}%"></span></span>
      <span class="bar-value">${val.toFixed(2)} s</span></div>`).join("");
}
[med, tail].forEach((el) => el.addEventListener("input", labels));
document.getElementById("p-run").addEventListener("click", runPct);
labels();
runPct();
</script>
