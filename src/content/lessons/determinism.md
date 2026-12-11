---
title: "Determinism: Getting the Same Result Again"
description: "Why the same prompt can give different answers, why even temperature 0 is not fully deterministic, and how to make LLM results reproducible."
date: 2026-12-11
topic: "LLM Basics"
num: 9
tags:
  - "LLM Basics"
readingTime: 15
intro: "You send the same prompt twice and get two different answers. Sometimes that is what you want; for tests, evaluation and debugging it is a problem. This lesson explains where the randomness comes from, why even <code>temperature=0</code> does not always fix it, and what you can do."
objectives:
  - "Name the sources of different outputs for the same prompt."
  - "Explain why temperature 0 is not always deterministic."
  - "Use seeds, fixed model versions and logging to improve reproducibility."
  - "Design evaluations that handle randomness."
quiz:
  - question: "With temperature 1.0, why are two answers to the same prompt different?"
    options:
      - "The model is retrained between the calls"
      - "Tokens are chosen at random, following the probabilities"
      - "The tokenizer changes"
      - "The context window is different"
    answer: 1
    explanation: "Sampling is random on purpose. Different early choices lead to different text."
  - question: "Why can temperature 0 still give different outputs?"
    options:
      - "Because temperature 0 is the same as temperature 1"
      - "Because GPU floating-point math can add numbers in different orders, and near-ties can flip"
      - "Because the prompt is shuffled"
      - "Because the API ignores temperature"
    answer: 1
    explanation: "Rounding makes the order of additions matter. Tiny changes can switch the top token when two logits are almost equal."
  - question: "How can other users' traffic change your result?"
    options:
      - "They can read your prompt"
      - "Batch size changes how the GPU splits the work, which changes the numbers"
      - "They change your temperature"
      - "It cannot"
    answer: 1
    explanation: "Many serving kernels are not batch-invariant, so the same request can give slightly different logits in different batches."
  - question: "What is a good practice for stable results from an API?"
    options:
      - "Use an alias like \"latest\""
      - "Use a pinned, dated model version and log all settings"
      - "Never log prompts"
      - "Use the highest temperature"
    answer: 1
    explanation: "Aliases can change. Pinned versions plus full logs let you repeat and debug."
  - question: "How should you test an LLM feature in CI?"
    options:
      - "Compare the output to an exact expected string"
      - "Check properties like valid JSON or key facts, or use cached responses"
      - "Run it once and trust it"
      - "Skip tests for LLM features"
    answer: 1
    explanation: "Exact strings break easily. Property checks and caching make tests stable."
references:
  - "He and Thinking Machines Lab (2025). <a href=\"https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/\">Defeating Nondeterminism in LLM Inference</a>. Explains batch effects in detail."
  - "Goldberg (1991). <a href=\"https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html\">What Every Computer Scientist Should Know About Floating-Point Arithmetic</a>."
  - "PyTorch. <a href=\"https://pytorch.org/docs/stable/notes/randomness.html\">Reproducibility</a>."
  - "OpenAI Cookbook. <a href=\"https://cookbook.openai.com/examples/reproducible_outputs_with_the_seed_parameter\">How to make your completions outputs consistent with the seed parameter</a>."
---

<section class="chapter" id="section-1">
<h2>1. Source 1: sampling</h2>
<p>With temperature above 0, the model picks tokens at random (LLM Basics - 6). Different random choices early in the answer lead to completely different text later. This randomness is on purpose.</p>
<p>Two ways to control it:</p>
<ul>
  <li><strong>Temperature 0</strong> (greedy): always take the most likely token.</li>
  <li><strong>A fixed seed:</strong> the random number generator gives the same sequence every time. Local tools (llama.cpp, Ollama, vLLM, Hugging Face) support a <code>seed</code>. Some APIs also accept a seed, but only promise "best effort".</li>
</ul>
</section>
<section class="chapter" id="section-2">
<h2>2. Source 2: floating-point math on GPUs</h2>
<p>Even with temperature 0, results can change. The reason is surprising: in floating-point math, <strong>the order of additions changes the result</strong>. <code>(a + b) + c</code> is not always exactly equal to <code>a + (b + c)</code>, because every step rounds to the nearest number the format can store.</p>
<p>A GPU adds thousands of numbers in parallel, and the order can depend on how the work is split. Try it: the lab below adds the same numbers in 32-bit floats, in different orders.</p>
<details class="lab">
  <summary>Interactive lab — the same numbers, different sums</summary>
<div class="demo" id="fp-demo">
  <p>We add <strong>10,000</strong> numbers of very different sizes (fixed list) using 32-bit floats, like a GPU does.</p>
  <div class="demo-row">
    <button class="btn" type="button" id="fp-run">Shuffle the order and add again</button>
    <button class="btn secondary" type="button" id="fp-reset">Reset</button>
  </div>
  <pre class="output" id="fp-out" aria-live="polite"></pre>
</div>
</details>
<p>These tiny differences usually do not matter. But if two tokens have almost the same logit, a tiny change can switch which one is on top, and with greedy decoding the whole answer then goes a different way:</p>
<details class="lab">
  <summary>Interactive lab — a near-tie flips the greedy choice</summary>
<div class="demo" id="tie-demo">
  <div class="calc-grid">
    <label>Logit gap between the top 2 tokens: <output id="tie-gap-out"></output><input type="range" id="tie-gap" min="0" max="0.01" step="0.0005" value="0.002" /></label>
    <label>Size of numeric noise: <output id="tie-noise-out"></output><input type="range" id="tie-noise" min="0" max="0.01" step="0.0005" value="0.006" /></label>
  </div>
  <div class="demo-row"><button class="btn" type="button" id="tie-run">Run greedy decoding 100 times</button></div>
  <p class="result" id="tie-out" aria-live="polite"></p>
</div>
</details>
</section>
<section class="chapter" id="section-3">
<h2>3. Source 3: batching and serving</h2>
<p>On a server, your request is processed together with other users' requests (LLM Basics - 13). The batch size changes how the GPU splits the work, so it changes the order of additions, and so the numbers. Your result can depend on how busy the server is! Mixture-of-Experts models can add more variation, because routing tokens to experts can depend on the batch.</p>
<p>Two more causes outside the math:</p>
<ul>
  <li><strong>Model updates:</strong> a name like <code>gpt-4o</code> or any name ending in <code>-latest</code> is often an <em>alias</em> that can point to a newer version later. Use a dated or pinned version when you need stable results.</li>
  <li><strong>Hidden changes:</strong> the provider may change system prompts, safety filters or hardware.</li>
</ul>
<p>CV comparison: you have probably seen this in PyTorch. Training is not exactly repeatable unless you fix seeds and turn on deterministic algorithms, for example <code>torch.use_deterministic_algorithms(True)</code>, which is often slower. LLM serving has the same trade-off between speed and exact repeatability.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. Practical checklist</h2>
<table>
  <thead><tr><th>Goal</th><th>What to do</th></tr></thead>
  <tbody>
    <tr><td>Most repeatable output</td><td>Temperature 0, a fixed seed, a pinned model version</td></tr>
    <tr><td>Debugging</td><td>Log the full prompt, all settings, the model version and the output for every call</td></tr>
    <tr><td>Tests in CI</td><td>Cache responses, or check properties (valid JSON, contains the key facts) instead of exact text</td></tr>
    <tr><td>Evaluation</td><td>Run each test several times and report the average and the spread, not one lucky run</td></tr>
    <tr><td>Local model, exact repeat</td><td>Same hardware, same software versions, fixed seed, batch size 1</td></tr>
  </tbody>
</table>
</section>
<section class="chapter" id="section-5">
<h2>Key takeaways</h2>
<ul>
  <li>Different outputs come from <strong>sampling</strong>, <strong>floating-point order</strong>, <strong>batching</strong>, and <strong>model or system changes</strong>.</li>
  <li>Temperature 0 removes sampling randomness, but not numeric differences; near-ties can still flip.</li>
  <li>Pin model versions, set seeds, and log everything.</li>
  <li>Test properties rather than exact strings, and evaluate with repeated runs.</li>
</ul>
</section>
<script>
// Small seeded random generator so the demo list is the same for everyone.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// ---- Demo 1: float32 sums in different orders ----
const rand = mulberry32(42);
const values = Array.from({ length: 10000 }, () => (rand() - 0.5) * 10 ** Math.floor(rand() * 8 - 3));
const sum32 = (list) => list.reduce((acc, v) => Math.fround(acc + Math.fround(v)), 0);
const original = sum32(values);
const exact = values.reduce((a, v) => a + Math.fround(v), 0); // 64-bit reference
const seen = new Set([original]);
let runs = 0;
function report(latest) {
  document.getElementById("fp-out").textContent =
    `Original order (float32): ${original}\n` +
    (latest === undefined ? "" : `This order    (float32): ${latest}\n`) +
    `More exact (float64)    : ${exact}\n\n` +
    `Orders tried: ${runs}   Different float32 results so far: ${seen.size}`;
}
document.getElementById("fp-run").addEventListener("click", () => {
  const shuffled = values.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const s = sum32(shuffled);
  seen.add(s); runs++;
  report(s);
});
document.getElementById("fp-reset").addEventListener("click", () => { seen.clear(); seen.add(original); runs = 0; report(); });
report();
// ---- Demo 2: near-tie flips ----
const gapIn = document.getElementById("tie-gap"), noiseIn = document.getElementById("tie-noise");
function labels() {
  document.getElementById("tie-gap-out").textContent = Number(gapIn.value).toFixed(4);
  document.getElementById("tie-noise-out").textContent = Number(noiseIn.value).toFixed(4);
}
document.getElementById("tie-run").addEventListener("click", () => {
  const gap = Number(gapIn.value), noise = Number(noiseIn.value);
  let flips = 0;
  for (let i = 0; i < 100; i++) {
    const a = 5 + gap + (Math.random() - 0.5) * noise; // "Paris"
    const b = 5 + (Math.random() - 0.5) * noise;       // "Lyon"
    if (b > a) flips++;
  }
  document.getElementById("tie-out").textContent =
    `Token A was chosen ${100 - flips} times, token B ${flips} times.` +
    (flips ? " Same prompt, temperature 0, different answers." : " Stable: the gap is bigger than the noise.");
});
[gapIn, noiseIn].forEach((el) => el.addEventListener("input", labels));
labels();
</script>
