---
title: "How to Choose a Model for Your Task, Budget and Data Rules"
description: "A step-by-step way to choose an LLM: define success, list constraints, shortlist, build a small test set, and compare quality, cost and latency."
date: 2026-12-11
topic: "LLM Basics"
num: 15
tags:
  - "LLM Basics"
readingTime: 20
intro: "There are hundreds of models, and new ones every week. Leaderboards can help, but they cannot tell you which model is best for <em>your</em> task. This last lesson of Part A gives you a simple, repeatable process to choose, using everything you learned so far."
objectives:
  - "Turn a task into clear success criteria."
  - "List the constraints: budget, latency, data rules, language and features."
  - "Build a small test set and know how many examples you need."
  - "Compare models with a weighted decision table and pick the smallest model that is good enough."
quiz:
  - question: "What is the first step when choosing a model?"
    options:
      - "Pick the model at the top of a leaderboard"
      - "Define the task and a measurable \"good enough\""
      - "Buy a GPU"
      - "Pick the cheapest model"
    answer: 1
    explanation: "Without clear success criteria you cannot tell which model is good enough."
  - question: "Your data must not leave the company network. What does this mean for the choice?"
    options:
      - "Any API model is fine"
      - "You need a model you can run in-house, usually an open-weight model"
      - "You must use the largest model"
      - "You cannot use any LLM"
    answer: 1
    explanation: "Data rules are a hard constraint. Self-hosting an open model keeps the data inside."
  - question: "Why is your own test set better than a public leaderboard for the final choice?"
    options:
      - "Leaderboards are always wrong"
      - "Your task and data differ from general benchmarks, and benchmarks may be contaminated"
      - "Test sets are free"
      - "Leaderboards do not include closed models"
    answer: 1
    explanation: "Leaderboards are a good start, but only your real examples show performance on your task."
  - question: "Model A scores 88% and model B 92% on 50 test examples. What should you conclude?"
    options:
      - "B is clearly better"
      - "The difference may be noise; the margin of error is about ±8 points at this size"
      - "A is better"
      - "Both models are broken"
    answer: 1
    explanation: "With n = 50 and p ≈ 0.9, the 95% margin is about ±8–9 points, so the gap is not reliable. Use more examples."
  - question: "Which choice rule does this lesson recommend?"
    options:
      - "Always the biggest model"
      - "The smallest, cheapest model that passes your test set"
      - "The newest model"
      - "The model with the longest context"
    answer: 1
    explanation: "If a smaller model meets your bar, it saves cost and latency. Keep the test set to re-check later."
---

<section class="chapter" id="section-1">
<h2>1. The process</h2>
<ol>
  <li><strong>Define the task and "good enough".</strong> For example: "extract invoice number, date and total from Vietnamese PDFs; at least 95% of fields correct".</li>
  <li><strong>List hard constraints.</strong> Anything that rules a model out completely (see section 2).</li>
  <li><strong>Shortlist 3–5 models.</strong> Include at least one strong closed model, one cheap closed model, and one or two open models.</li>
  <li><strong>Build a test set</strong> of real examples with correct answers (section 3).</li>
  <li><strong>Run every model</strong> on the test set. Record quality, cost and latency (LLM Basics - 14).</li>
  <li><strong>Pick the smallest, cheapest model that passes</strong>, and keep the test set to re-check when new models or new versions appear.</li>
</ol>
</section>
<section class="chapter" id="section-2">
<h2>2. Constraints to check</h2>
<table>
  <thead><tr><th>Constraint</th><th>Questions to ask</th></tr></thead>
  <tbody>
    <tr><td>Data rules</td><td>May this data leave our network? Which country must it stay in? Does the provider use API data for training (check its policy)? If data must stay in-house, you need an open model (LLM Basics - 11).</td></tr>
    <tr><td>Budget</td><td>Requests per day × tokens per request × price. Is it within budget at 10× the traffic?</td></tr>
    <tr><td>Latency</td><td>What p95 TTFT and total time can users accept? Reasoning models may be too slow (LLM Basics - 5).</td></tr>
    <tr><td>Language</td><td>How good is it in Vietnamese? How many tokens does Vietnamese text cost with its tokenizer (LLM Basics - 1)?</td></tr>
    <tr><td>Context length</td><td>Do your prompts and documents fit, with room for the answer?</td></tr>
    <tr><td>Features</td><td>Do you need images, tools/function calling, JSON output, logprobs, or fine-tuning?</td></tr>
    <tr><td>License</td><td>For open models: does the license allow your use?</td></tr>
  </tbody>
</table>
</section>
<section class="chapter" id="section-3">
<h2>3. Your own test set beats leaderboards</h2>
<p>Public leaderboards are a good place to <em>start</em>. But they test general tasks, models may have seen the test questions during training (<em>contamination</em>), and your data (Vietnamese invoices, your domain words) is different. So build a small test set from <strong>real examples</strong>:</p>
<ul>
  <li>Start with 30–100 examples that look like real traffic, including hard and strange cases.</li>
  <li>Write the correct answer for each, and decide how to score: exact match, field-level accuracy, or a rubric.</li>
  <li>Keep it fixed, so you can compare models fairly over time.</li>
</ul>
<p>How many examples do you need? An accuracy measured on only a few examples is uncertain. With 50 examples, the 95% margin of error is about ±8 points, so "88% vs. 92%" is usually not a real difference.</p>
<p>CV comparison: it is the same as choosing a detector. You would not pick one only from its COCO mAP; you test it on images from your own cameras.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. Compare with a weighted table</h2>
<p>After testing, put the results in a table and weight what matters to you. Score each option on each criterion (quality, speed, cost, data rules), multiply each score by its weight, and add them up. Small changes in the weights can change the ranking, so agree on the weights before you look at the results.</p>
</section>
<section class="chapter" id="section-5">
<h2>5. Common good patterns</h2>
<ul>
  <li><strong>Start strong, then go cheaper.</strong> Build the first version with a top model to learn what "good" looks like. Then test whether a cheaper model reaches the same score.</li>
  <li><strong>Routing (cascade).</strong> Send easy requests to a small model and hard ones to a big one. Use a simple rule or the small model's confidence (LLM Basics - 10) to decide.</li>
  <li><strong>Keep the model swappable.</strong> Call models through one small function or an OpenAI-compatible client, so changing models is one line, not a rewrite.</li>
  <li><strong>Re-test regularly.</strong> New models appear often. With a fixed test set, checking a new one takes minutes.</li>
</ul>
</section>
<section class="chapter" id="section-6">
<h2>Key takeaways</h2>
<ul>
  <li>Define the task and a measurable "good enough" first.</li>
  <li>Hard constraints (data rules, budget, latency, language, features, license) remove options early.</li>
  <li>Your own test set of real examples matters more than leaderboards; small test sets have large error bars.</li>
  <li>Use a weighted table, choose the <strong>smallest model that passes</strong>, and keep it easy to swap.</li>
</ul>
</section>
