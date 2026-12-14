---
title: "An LLM Report Card for One Vietnamese Task"
description: "Big exercise for Part A: compare three models on a real Vietnamese task (tokens, sampling, confidence, hallucination, speed and cost) and write a recommendation."
date: 2026-12-12
topic: "LLM Basics"
num: 15
kind: "project"
label: "Big exercise - Part A"
tags:
  - "LLM Basics"
readingTime: 8
intro: "<strong>Do this after Big exercise B</strong> (the support inbox agent), when you need to choose the right model for your own agent. This big exercise uses everything from Part A (LLM Basics - 1 to 15). You choose one real task, test three models on it from every angle you have learned, and write a <strong>report card</strong> that recommends one model. There is no answer key: the requirements and hints below are your guide. Plan for 6 to 10 hours."
objectives:
  - "Build a small, repeatable test set and test script for one task."
  - "Compare models on quality, consistency, confidence, hallucination, speed and cost."
  - "Turn measurements into a clear, honest recommendation."
---

      <section class="chapter" id="section-1">
      <h2>1. The goal</h2>
      <p>Pick <strong>one</strong> task you care about where the input is in Vietnamese. Some ideas:</p>
      <ul>
        <li><strong>Recommended:</strong> the classification or extraction step of your support inbox agent from Big exercise B. Then the report card tells you which model your agent should use.</li>
        <li>Sort customer messages into categories.</li>
        <li>Answer questions about a short product manual or policy text.</li>
        <li>Summarize Vietnamese news articles in English.</li>
        <li>Explain error messages from your CV tools in simple words.</li>
      </ul>
      <p>At the end you will have a <strong>report card</strong>: a short document that says which model to use for this task, with which settings, and why, backed by your own numbers.</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Requirements</h2>
      <ol>
        <li><strong>Test set.</strong> At least 30 inputs with an expected answer or a scoring checklist. Include 5 "trap" inputs whose answer is <em>not</em> in the input or cannot be known.</li>
        <li><strong>Models.</strong> At least three: one closed model through an API, and two open models of different sizes running locally (Ollama or llama.cpp). vLLM is optional. (LLM Basics - 11, 12, 13)</li>
        <li><strong>Tokens.</strong> Count the tokens of your inputs in Vietnamese and in an English translation, with at least two different tokenizers. Show how this changes cost and context use. (LLM Basics - 1)</li>
        <li><strong>Quality.</strong> Score every model on the full test set with the same prompt.</li>
        <li><strong>Sampling and consistency.</strong> Run each model at temperature 0 and at temperature 0.8 (3 samples per input). Report how often the answer changes and which setting scores better. (LLM Basics - 5 and 9)</li>
        <li><strong>Confidence.</strong> For at least one model that returns logprobs, check whether low confidence matches wrong answers. If no model gives logprobs, say so and explain what you would do instead. (LLM Basics - 9)</li>
        <li><strong>Hallucination.</strong> On the 5 trap inputs, count how often each model invents an answer and how often it says it does not know. Try one prompt change that reduces invention. (LLM Basics - 7)</li>
        <li><strong>Speed and cost.</strong> Median and p95 latency, time to first token, tokens per second, and cost per 1,000 requests for every model. (LLM Basics - 6 and 14)</li>
        <li><strong>Long input.</strong> One test with an input close to the context limit of a local model. Note what happens to memory, speed and quality. (LLM Basics - 4)</li>
        <li><strong>Recommendation.</strong> One page: the chosen model and settings, the evidence, the main risks, and what would make you change the choice. (LLM Basics - 15)</li>
      </ol>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. What to hand in</h2>
      <ul>
        <li>A folder (or repo) with one script that runs the whole test again from start to end.</li>
        <li>All raw model outputs saved in a file (for example JSONL), so you can re-score without calling the models again.</li>
        <li>A results table (CSV) with one row per model and setting.</li>
        <li>The report card in Markdown with the table and at least two charts (for example quality vs. cost, and latency per model).</li>
      </ul>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Hints</h2>
      <p>Open a hint only when you need it.</p>
      <details class="lab">
        <summary>Hint 1 — Start small</summary>
        <div class="demo"><p>Make the full pipeline work with 5 inputs and 1 model first: call, save, score, table. Only then add models and inputs. Most time is lost debugging a big run that fails at the end.</p></div>
      </details>
      <details class="lab">
        <summary>Hint 2 — One client for all models</summary>
        <div class="demo"><p>Ollama, vLLM and most APIs speak the OpenAI-compatible API. Keep a list of <code>(name, base_url, model)</code> entries and loop over it, so every model gets exactly the same prompt and settings.</p></div>
      </details>
      <details class="lab">
        <summary>Hint 3 — Scoring without a person for every answer</summary>
        <div class="demo"><p>For categories, compare labels exactly. For free text, write a checklist per input (for example: "mentions the battery problem", "is one sentence") and score items as yes/no. Score a few by hand to check your checklist is fair.</p></div>
      </details>
      <details class="lab">
        <summary>Hint 4 — Fair speed numbers</summary>
        <div class="demo"><p>Warm up each local model before measuring. p95 needs enough runs (at least 20). Write down your hardware. Do not compare a local model on a laptop CPU with an API on a data-center GPU without saying so.</p></div>
      </details>
      <details class="lab">
        <summary>Hint 5 — Cost</summary>
        <div class="demo"><p>Use the token counts the API returns (<code>usage</code>), not your own guess. For reasoning models, count the thinking tokens too. For local models, cost per request is close to zero, but write down what hardware you would need in production.</p></div>
      </details>
      <details class="lab">
        <summary>Hint 6 — Trap inputs</summary>
        <div class="demo"><p>Good traps ask about something that sounds normal but is missing: a price that is not in the text, a person who does not exist, a date in the future. Decide before you run what an honest answer looks like ("The text does not say").</p></div>
      </details>
      <details class="lab">
        <summary>Hint 7 — Keep the budget small</summary>
        <div class="demo"><p>Use a small, cheap API model, set <code>max_tokens</code>, and cache outputs by a hash of (model, prompt, settings). The whole exercise can cost less than a few dollars.</p></div>
      </details>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Check yourself</h2>
      <ul>
        <li>Someone else could run your script and get the same table (apart from small speed differences).</li>
        <li>Every claim in your recommendation points to a number in your table.</li>
        <li>You report at least one result that surprised you, and one weakness of your own test.</li>
        <li>You could explain your choice in two minutes to a teammate who did not read the report.</li>
      </ul>
      </section>
