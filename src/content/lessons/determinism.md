---
title: "Determinism: Getting the Same Result Again"
description: "Why the same prompt can give different answers, why even temperature 0 is not fully deterministic, and how to make LLM results reproducible."
date: 2026-12-11
topic: "LLM Basics"
num: 8
optional: true
tags:
  - "LLM Basics"
readingTime: 15
intro: "<strong>Optional.</strong> This page is about why outputs can still change at temperature 0. You can skip it and still build agents; read it when you want to go deeper. You send the same prompt twice and get two different answers. Sometimes that is what you want; for tests, evaluation and debugging it is a problem. This lesson explains where the randomness comes from, why even <code>temperature=0</code> does not always fix it, and what you can do."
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
---

<section class="chapter" id="section-1" data-level="nice">
<h2>1. Source 1: sampling</h2>
<p>With temperature above 0, the model picks tokens at random (LLM Basics - 5). Different random choices early in the answer lead to completely different text later. This randomness is on purpose.</p>
<p>Two ways to control it:</p>
<ul>
  <li><strong>Temperature 0</strong> (greedy): always take the most likely token.</li>
  <li><strong>A fixed seed:</strong> the random number generator gives the same sequence every time. Local tools (llama.cpp, Ollama, vLLM, Hugging Face) support a <code>seed</code>. Some APIs also accept a seed, but only promise "best effort".</li>
</ul>
</section>
<section class="chapter" id="section-2" data-level="nice">
<h2>2. Source 2: floating-point math on GPUs</h2>
<p>Even with temperature 0, results can change. The reason is surprising: in floating-point math, <strong>the order of additions changes the result</strong>. <code>(a + b) + c</code> is not always exactly equal to <code>a + (b + c)</code>, because every step rounds to the nearest number the format can store.</p>
<p>A GPU adds thousands of numbers in parallel, and the order can depend on how the work is split. Adding the same 32-bit numbers in a different order can give a slightly different sum, and one tiny difference can change which token wins.</p>
<p>These tiny differences usually do not matter. But if two tokens have almost the same logit, a tiny change can switch which one is on top, and with greedy decoding the whole answer then goes a different way:</p>
</section>
<section class="chapter" id="section-3" data-level="nice">
<h2>3. Source 3: batching and serving</h2>
<p>On a server, your request is processed together with other users' requests (LLM Basics - 13). The batch size changes how the GPU splits the work, so it changes the order of additions, and so the numbers. Your result can depend on how busy the server is! Mixture-of-Experts models can add more variation, because routing tokens to experts can depend on the batch.</p>
<p>Two more causes outside the math:</p>
<ul>
  <li><strong>Model updates:</strong> a name like <code>gpt-4o</code> or any name ending in <code>-latest</code> is often an <em>alias</em> that can point to a newer version later. Use a dated or pinned version when you need stable results.</li>
  <li><strong>Hidden changes:</strong> the provider may change system prompts, safety filters or hardware.</li>
</ul>
<p>CV comparison: you have probably seen this in PyTorch. Training is not exactly repeatable unless you fix seeds and turn on deterministic algorithms, for example <code>torch.use_deterministic_algorithms(True)</code>, which is often slower. LLM serving has the same trade-off between speed and exact repeatability.</p>
</section>
<section class="chapter" id="section-4" data-level="nice">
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
<section class="chapter" id="section-5" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Different outputs come from <strong>sampling</strong>, <strong>floating-point order</strong>, <strong>batching</strong>, and <strong>model or system changes</strong>.</li>
  <li>Temperature 0 removes sampling randomness, but not numeric differences; near-ties can still flip.</li>
  <li>Pin model versions, set seeds, and log everything.</li>
  <li>Test properties rather than exact strings, and evaluate with repeated runs.</li>
</ul>
</section>
