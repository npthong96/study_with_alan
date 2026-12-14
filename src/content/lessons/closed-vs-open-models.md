---
title: "Closed Models via API vs. Open Models"
description: "The difference between closed API models and open-weight models like Qwen, Llama and Gemma, how to read model names, and how to choose between them."
date: 2026-12-11
topic: "LLM Basics"
num: 11
tags:
  - "LLM Basics"
readingTime: 15
intro: "There are two main ways to use an LLM. You can call a <strong>closed model</strong> like GPT, Claude or Gemini through the provider's API, or you can download an <strong>open model</strong> like Qwen, Llama or Gemma and run it yourself. This lesson compares the two and teaches you to read the strange names of open models."
objectives:
  - "Explain the difference between closed models and open-weight models."
  - "Compare them on quality, cost, privacy, control and effort."
  - "Understand that \"open weights\" is not always \"open source\"."
  - "Read a model name like <code>Qwen2.5-7B-Instruct-Q4_K_M.gguf</code>."
quiz:
  - question: "What is a key advantage of an open-weight model?"
    options:
      - "It is always the most accurate model"
      - "Your data can stay on your own machines and you control the version"
      - "It needs no hardware"
      - "It never needs updates"
    answer: 1
    explanation: "With open weights you run the model yourself, so data and versions are under your control."
  - question: "What is a key advantage of a closed API model?"
    options:
      - "You can change its weights"
      - "It is usually the strongest and you do not need to run any infrastructure"
      - "It is always free"
      - "Your data never leaves your network"
    answer: 1
    explanation: "Closed models are ready to use and often lead in quality, but data goes to the provider."
  - question: "Does \"open weights\" always mean \"open source\"?"
    options:
      - "Yes, always"
      - "No, often only the weights are shared, and licenses can have conditions"
      - "Only for models under 1B parameters"
      - "Only on Hugging Face"
    answer: 1
    explanation: "Training data and code are often not shared, and some licenses restrict use. Read the license."
  - question: "What does \"30B-A3B\" mean in a model name?"
    options:
      - "30 layers and 3 attention heads"
      - "A Mixture-of-Experts model with 30B parameters in total and about 3B active per token"
      - "30B tokens of training data"
      - "Version 30, build 3"
    answer: 1
    explanation: "MoE models use only some experts per token, so they are fast, but all weights must fit in memory."
  - question: "What does \"Q4_K_M\" in a GGUF file name tell you?"
    options:
      - "The model has 4 billion parameters"
      - "The weights are quantized to about 4 bits"
      - "It is the 4th version"
      - "It needs 4 GPUs"
    answer: 1
    explanation: "Q4_K_M is a llama.cpp quantization type with about 4-bit weights, which makes the file much smaller."
---

<section class="chapter" id="section-1">
<h2>1. Closed models</h2>
<p>A <strong>closed model</strong> runs only on the provider's servers. You send a request over HTTPS and pay per token. Examples: OpenAI GPT, Anthropic Claude, Google Gemini.</p>
<ul>
  <li><strong>Strengths:</strong> usually the strongest models available; nothing to install or run; they scale to any traffic; extra features like vision, tools and long context are ready to use.</li>
  <li><strong>Weaknesses:</strong> your data leaves your network (read the provider's data policy); you pay for every token; there are rate limits; the provider can change or retire a model; you cannot change the weights.</li>
</ul>
</section>
<section class="chapter" id="section-2">
<h2>2. Open models</h2>
<p>An <strong>open-weight model</strong> lets you download its weights and run it on your own hardware or any cloud. Examples: Qwen (Alibaba), Llama (Meta), Gemma (Google), Mistral, DeepSeek.</p>
<ul>
  <li><strong>Strengths:</strong> data can stay on your machines; no per-token fee; the version never changes unless you change it; you can fine-tune it; it can run offline.</li>
  <li><strong>Weaknesses:</strong> you need GPUs and the skills to run them (LLM Basics - 12 and 13); the best open models are often a step behind the best closed ones; you are responsible for updates, safety filters and scaling.</li>
</ul>
<p>There is also a middle way: many cloud companies host open models behind an API. You get open-model prices and versions without running GPUs, but your data still leaves your network.</p>
<h3>"Open weights" is not always "open source"</h3>
<p>Many "open" models share only the weights, not the training data or full training code. Their <strong>licenses</strong> also differ: some use permissive licenses like Apache 2.0, while others have their own terms with conditions on use. Always read the license before using a model in a product.</p>
</section>
<section class="chapter" id="section-3">
<h2>3. Side by side</h2>
<table>
  <thead><tr><th></th><th>Closed (API)</th><th>Open (self-hosted)</th></tr></thead>
  <tbody>
    <tr><td>Top quality</td><td>Usually the best</td><td>Good, often a step behind</td></tr>
    <tr><td>Start-up effort</td><td>Minutes</td><td>Hours to days</td></tr>
    <tr><td>Cost shape</td><td>Pay per token</td><td>Pay for GPUs, used or not</td></tr>
    <tr><td>Data privacy</td><td>Data goes to the provider</td><td>Data can stay in-house</td></tr>
    <tr><td>Version control</td><td>Provider decides</td><td>You decide</td></tr>
    <tr><td>Fine-tuning</td><td>Limited, if offered</td><td>Full control</td></tr>
  </tbody>
</table>
<p>CV comparison: it is like choosing between a cloud vision API and deploying your own detector. The cloud API is quick to start; your own model gives control, privacy and lower cost at high volume.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. Reading model names</h2>
<p>Open model names pack a lot of information:</p>
<ul>
  <li><strong>Size:</strong> <code>7B</code> = 7 billion parameters. Bigger is usually smarter but needs more memory.</li>
  <li><strong>Mixture of Experts:</strong> <code>30B-A3B</code> = 30B parameters in total, but only about 3B are <em>active</em> for each token. Faster than a dense 30B model, but all 30B must still fit in memory.</li>
  <li><strong>Type:</strong> <code>Instruct</code> or <code>Chat</code> = tuned to follow instructions (see the optional LLM Basics - 3). <code>Base</code> = pretrained only.</li>
  <li><strong>Format and quantization:</strong> <code>GGUF</code> is the file format for llama.cpp and Ollama; <code>Q4_K_M</code> means about 4-bit weights; <code>AWQ</code>, <code>GPTQ</code> and <code>FP8</code> are other compressed formats, common with vLLM.</li>
</ul>
</section>
<section class="chapter" id="section-5">
<h2>Key takeaways</h2>
<ul>
  <li><strong>Closed models</strong>: strongest and easiest, but data leaves your network and you pay per token.</li>
  <li><strong>Open-weight models</strong>: control, privacy and fine-tuning, but you run the infrastructure.</li>
  <li>Open weights ≠ open source; always check the <strong>license</strong>.</li>
  <li>Model names tell you the size, active parameters (MoE), type (Instruct/Base) and file format or quantization.</li>
</ul>
</section>
