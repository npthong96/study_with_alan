---
title: "Measure Two Models and Choose One"
description: "Small practice for Lesson 3: run two model sizes locally, measure time to first token and speed, estimate cost per 1,000 requests, and write a short decision."
date: 2026-12-12
topic: "LLM Basics"
num: 15
kind: "practice"
label: "Practice - Lesson 3"
tags:
  - "LLM Basics"
readingTime: 10
intro: "This short practice puts Lesson 3 (LLM Basics - 11 to 15) together. You run two sizes of the same open model on your own machine, measure how fast they are, compare them with an API on cost, and write a five-line decision. It takes about one to two hours."
objectives:
  - "Run two open models locally with Ollama and call them with the openai SDK."
  - "Measure time to first token (TTFT), output speed and total time with streaming."
  - "Estimate the cost of 1,000 requests for an API model."
  - "Write a short, honest model choice with numbers."
---

      <section class="chapter" id="section-1">
      <h2>1. The task</h2>
      <p>Your small app summarizes Vietnamese product reviews into <strong>one English sentence</strong>. You must choose between:</p>
      <ul>
        <li>a <strong>small</strong> local model: <code>qwen2.5:1.5b</code></li>
        <li>a <strong>medium</strong> local model: <code>qwen2.5:7b</code></li>
        <li>optional: one cheap <strong>API</strong> model you already have access to</li>
      </ul>
      <p>Use 10 reviews. Here are three to start; write seven more (short, long, angry, mixed, with typos):</p>
<pre class="output" data-lang="python"><code>REVIEWS = [
    "Giao hàng nhanh, đóng gói cẩn thận. Tai nghe nghe hay nhưng pin hơi yếu.",
    "Áo bị lỗi đường may, nhắn shop 3 ngày không trả lời. Rất thất vọng!!!",
    "Nồi chiên dùng ổn, hơi ồn. Giá này thì chấp nhận được.",
]</code></pre>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Steps</h2>
      <ol>
        <li>Pull both models with Ollama and check they answer (LLM Basics - 12).</li>
        <li>Write one function that sends a prompt with <code>stream=True</code> and records: time to first token, number of output tokens, output speed (tokens per second) and total time (LLM Basics - 6 and 14).</li>
        <li>Run all 10 reviews on each model with <code>temperature=0</code>. Report the <strong>median</strong> of each number.</li>
        <li>Read the 20 summaries and give each a quality score: 2 = good, 1 = usable, 0 = wrong.</li>
        <li>For the API model (or with a price you look up), estimate the cost of <strong>1,000 requests</strong> from your average input and output tokens (LLM Basics - 14).</li>
        <li>Write a five-line decision: which model, which settings, why, the main risk, and when you would change your mind (LLM Basics - 15).</li>
      </ol>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Hints</h2>
      <ul>
        <li><strong>Warm up first.</strong> The first call loads the model into memory and can take many seconds. Send one short prompt before you start measuring.</li>
        <li><strong>Time to first token</strong> = time from sending the request to the first non-empty chunk. <strong>Output speed</strong> = (tokens − 1) ÷ (time from first to last token).</li>
        <li>With Ollama, one streamed chunk is usually one token, so counting chunks is a good estimate. For exact numbers, make a non-streaming call and read <code>resp.usage</code>.</li>
        <li>Use <code>time.perf_counter()</code>, not <code>time.time()</code>, for short intervals.</li>
        <li>Remember that Vietnamese uses more tokens than English (LLM Basics - 1). Look at the input token counts.</li>
        <li>Close other heavy programs while measuring, and note your hardware (CPU/GPU, RAM) in the result.</li>
      </ul>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Check yourself</h2>
      <p>You are done when you have:</p>
      <ul>
        <li>a table with one row per model: median TTFT, median tokens/s, median total time, average quality score, cost per 1,000 requests;</li>
        <li>the 20 summaries saved to a file, so you can re-score them later;</li>
        <li>a five-line decision that uses your numbers, not general opinions.</li>
      </ul>
      <p>Expect the small model to be clearly faster and the medium model to write better summaries, especially for mixed reviews. Your job is to decide whether the quality difference is worth the speed and memory difference <em>for this task</em>.</p>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Solution sketch</h2>
      <p>Try it yourself first. Open this only if you get stuck.</p>
      <details class="lab">
        <summary>Show a solution sketch</summary>
<pre class="output" data-lang="python"><code>import statistics
import time
from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
<span></span>
def measure(model: str, prompt: str) -&gt; dict:
    start = time.perf_counter()
    first = None
    chunks = 0
    parts = []
    stream = client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        temperature=0, max_tokens=120, stream=True,
    )
    for chunk in stream:
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta.content or ""
        if delta:
            if first is None:
                first = time.perf_counter()
            chunks += 1                       # about one token per chunk with Ollama
            parts.append(delta)
    end = time.perf_counter()
    speed = (chunks - 1) / (end - first) if chunks &gt; 1 else 0.0
    return {"ttft": first - start, "tps": speed, "total": end - start,
            "out_tokens": chunks, "text": "".join(parts)}
<span></span>
PROMPT = "Summarize this product review in one English sentence:\n\n{review}"
<span></span>
results = {}
for model in ["qwen2.5:1.5b", "qwen2.5:7b"]:
    measure(model, "Hi")                      # warm-up: loads the model
    rows = [measure(model, PROMPT.format(review=r)) for r in REVIEWS]
    results[model] = rows
    med = lambda key: statistics.median(r[key] for r in rows)
    print(f"{model:14} TTFT {med('ttft'):.2f}s  speed {med('tps'):.1f} tok/s  "
          f"total {med('total'):.2f}s")
<span></span>
def api_cost_per_1000(in_tokens: float, out_tokens: float,
                      price_in: float, price_out: float) -&gt; float:
    """Prices are per 1 million tokens. Returns the cost of 1,000 requests."""
    return 1000 * (in_tokens * price_in + out_tokens * price_out) / 1_000_000</code></pre>
      <p>A decision template:</p>
<pre class="output" data-lang="text"><code>Choice: qwen2.5:___ at temperature 0, max_tokens 120.
Why: quality ___ vs ___, median total time ___ s vs ___ s on my machine (___ GPU/CPU).
Cost: local = no cost per call; the API would cost about $___ per 1,000 requests.
Main risk: ___ (for example: mixed reviews are summarized too positively).
Change my mind if: ___ (for example: volume grows above ___ requests per day).</code></pre>
      </details>
      </section>
