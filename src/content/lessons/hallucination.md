---
title: "Why LLMs Hallucinate (Make Things Up)"
description: "What hallucination is, the main reasons LLMs produce confident false answers, and practical ways to reduce it."
date: 2026-12-11
topic: "LLM Basics"
num: 8
tags:
  - "LLM Basics"
readingTime: 15
intro: "Sometimes an LLM gives an answer that sounds perfect but is simply false: a wrong date, a paper that does not exist, a function that is not in the library. This is called <strong>hallucination</strong>. In this lesson you learn why it happens and what you can do about it."
objectives:
  - "Define hallucination and name its common types."
  - "Explain the main causes, from training to decoding."
  - "Explain why scoring rules can reward guessing."
  - "List practical ways to reduce hallucination in an app."
quiz:
  - question: "Which is the best description of a hallucination?"
    options:
      - "The model refuses to answer"
      - "Fluent, confident output that is false or not supported by the source"
      - "A spelling mistake"
      - "An answer that is too short"
    answer: 1
    explanation: "Hallucinations look like good answers, which is why they are dangerous."
  - question: "Why does next-token training lead to hallucination?"
    options:
      - "It teaches the model to produce likely text, which is not always true text"
      - "It uses too little data"
      - "It removes all facts from the model"
      - "It only trains on images"
    answer: 0
    explanation: "The model learns what text usually looks like. A plausible false sentence can be very likely."
  - question: "If wrong answers cost nothing and \"I don't know\" scores 0, what does a score-maximizing model learn?"
    options:
      - "To always say \"I don't know\""
      - "To guess, because a guess has a positive expected score"
      - "To write longer answers"
      - "To use a higher temperature"
    answer: 1
    explanation: "Any chance of being right beats a sure 0, so guessing wins unless wrong answers are penalized."
  - question: "Which facts is a model most likely to get wrong?"
    options:
      - "Very common facts, like the capital of France"
      - "Rare facts that appeared only a few times in training data"
      - "Simple grammar rules"
      - "The alphabet"
    answer: 1
    explanation: "Long-tail facts are learned weakly, so the model fills the gaps with plausible guesses."
  - question: "Which method helps most to make answers faithful to your own documents?"
    options:
      - "Raising the temperature"
      - "Grounding: give the documents and ask for answers with quotes or citations"
      - "Removing the system prompt"
      - "Using a smaller max tokens"
    answer: 1
    explanation: "Grounding with citations lets the model use the real source and lets you check each claim."
references:
  - "Ji et al. (2023). <a href=\"https://arxiv.org/abs/2202.03629\">Survey of Hallucination in Natural Language Generation</a>."
  - "Kalai et al. (2025). <a href=\"https://arxiv.org/abs/2509.04664\">Why Language Models Hallucinate</a>. Explains how scoring rules reward guessing."
  - "Kandpal et al. (2023). <a href=\"https://arxiv.org/abs/2211.08411\">Large Language Models Struggle to Learn Long-Tail Knowledge</a>."
  - "Zhang et al. (2023). <a href=\"https://arxiv.org/abs/2305.13534\">How Language Model Hallucinations Can Snowball</a>."
---

<section class="chapter" id="section-1">
<h2>1. What is a hallucination?</h2>
<p>A <strong>hallucination</strong> is output that is fluent and confident, but not true or not supported by the given information. Common types:</p>
<ul>
  <li><strong>Factual errors:</strong> wrong facts about the world, like a wrong year or a wrong author.</li>
  <li><strong>Unfaithful answers:</strong> the answer goes against a document you gave the model, or adds details that are not in it. This matters a lot for RAG (Part C).</li>
  <li><strong>Invented things:</strong> fake citations, URLs, quotes, or API functions that look real.</li>
</ul>
<p>The dangerous part is the confidence. A hallucination usually looks exactly like a correct answer.</p>
</section>
<section class="chapter" id="section-2">
<h2>2. Why it happens</h2>
<h3>The training goal is "plausible", not "true"</h3>
<p>Pretraining teaches the model to predict likely next tokens (LLM Basics - 2). A sentence like "The paper was written by Smith et al. in 2019" is very <em>likely</em> text, whether it is true or not. The model has no built-in check against the real world.</p>
<h3>Rare facts are weakly stored</h3>
<p>The model stores knowledge in its weights, in a compressed way. Facts that appear many times in the training data are learned well. Facts that appear only a few times (the "long tail") are learned weakly, and the model fills the gaps with something that sounds right. It also knows nothing after its <em>knowledge cutoff</em> date.</p>
<h3>Training and tests reward guessing</h3>
<p>Most benchmarks only count right answers. "I don't know" gets 0 points, the same as a wrong answer. So a model that always guesses scores higher than a model that admits it is unsure. Training that optimizes for these scores teaches the model to bluff. See this in the lab below.</p>
<details class="lab">
  <summary>Interactive lab — guess or say &quot;I don't know&quot;?</summary>
<div class="demo" id="guess-demo">
  <p>The model is unsure about a question. If it guesses, it is right with this probability:</p>
  <div class="calc-grid">
    <label>Chance a guess is right: <output id="g-p-out"></output><input type="range" id="g-p" min="0" max="1" step="0.05" value="0.3" /></label>
    <label>Penalty for a wrong answer: <output id="g-w-out"></output><input type="range" id="g-w" min="0" max="3" step="0.25" value="0" /></label>
  </div>
  <table>
    <thead><tr><th>Strategy</th><th>Expected score</th></tr></thead>
    <tbody>
      <tr><td>Guess</td><td id="g-guess"></td></tr>
      <tr><td>Say "I don't know"</td><td>0</td></tr>
    </tbody>
  </table>
  <p class="result" id="g-result" aria-live="polite"></p>
  <p class="stat">Right answer = +1, "I don't know" = 0, wrong answer = − penalty.</p>
</div>
</details>
<p>With no penalty, guessing always wins, even with a 5% chance. Only when wrong answers cost something does honesty become the better strategy for low-confidence questions.</p>
<h3>Decoding and "snowballing"</h3>
<p>Sampling (LLM Basics - 6) can pick a less likely, wrong token. And once a wrong word is written, the model tends to stay consistent with it: it writes more text that supports the mistake instead of correcting it. Researchers call this <em>snowballing</em>.</p>
<p>CV comparison: a detector can output a box with 0.9 confidence where there is no object at all. A high score is not proof of correctness, and an LLM's confident tone is not proof either.</p>
</section>
<section class="chapter" id="section-3">
<h2>3. How to reduce hallucination</h2>
<p>You cannot remove hallucination completely, but you can reduce it a lot:</p>
<table>
  <thead><tr><th>Method</th><th>How it helps</th></tr></thead>
  <tbody>
    <tr><td>Grounding (RAG)</td><td>Give the model the relevant documents and ask it to answer only from them, with citations (Part C).</td></tr>
    <tr><td>Allow "I don't know"</td><td>Say clearly in the prompt that "I don't know" is a good answer when the information is missing.</td></tr>
    <tr><td>Tools</td><td>Let the model use search, a calculator, or a database instead of memory (Part B, Lesson 6).</td></tr>
    <tr><td>Low temperature</td><td>For factual tasks, use temperature 0–0.3 to avoid unlikely tokens.</td></tr>
    <tr><td>Ask for quotes</td><td>Ask the model to quote the exact sentence from the document that supports each claim. Then check the quotes in code.</td></tr>
    <tr><td>Verify</td><td>Check links, numbers and code automatically; use a second model or a person for important answers.</td></tr>
  </tbody>
</table>
</section>
<section class="chapter" id="section-4">
<h2>4. Spot the warning signs</h2>
<p>Be extra careful when the model gives:</p>
<ul>
  <li>exact numbers, dates, or quotes without a source;</li>
  <li>references, DOIs or URLs (check that they exist);</li>
  <li>details about rare topics, small companies, or recent events;</li>
  <li>function names or settings for less popular libraries (check the docs).</li>
</ul>
</section>
<section class="chapter" id="section-5">
<h2>Key takeaways</h2>
<ul>
  <li>A <strong>hallucination</strong> is fluent, confident output that is false or not supported by the source.</li>
  <li>Causes: next-token training rewards plausible text, rare facts are stored weakly, scoring rewards guessing, and sampling errors can snowball.</li>
  <li>Confidence is not correctness, for LLMs as for detectors.</li>
  <li>Reduce it with grounding, permission to say "I don't know", tools, low temperature, quotes and verification.</li>
</ul>
</section>
<script>
// ---- Guess or abstain ----
const gp = document.getElementById("g-p"), gw = document.getElementById("g-w");
function renderGuess() {
  const p = Number(gp.value), w = Number(gw.value);
  document.getElementById("g-p-out").textContent = `${Math.round(p * 100)}%`;
  document.getElementById("g-w-out").textContent = w === 0 ? "0 (accuracy only)" : `−${w}`;
  const score = p * 1 - (1 - p) * w;
  document.getElementById("g-guess").textContent = score.toFixed(2);
  document.getElementById("g-result").textContent =
    score > 0 ? "Guessing scores higher. A model trained on this rule learns to bluff."
    : score < 0 ? "Saying \"I don't know\" scores higher. Honesty is rewarded."
    : "Both strategies score the same.";
}
[gp, gw].forEach((el) => el.addEventListener("input", renderGuess));
renderGuess();
</script>
