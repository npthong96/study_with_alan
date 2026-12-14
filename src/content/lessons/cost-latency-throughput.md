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
      <p>The key number is the <strong>throughput you really reach</strong>, which depends on batching (the server answers many requests together; see the optional LLM Basics - 13) and on how busy the server is. A GPU that is busy 20% of the day makes every token 5× more expensive than a GPU that is always busy. Self-hosting usually wins only at high, steady volume, or when data rules require it.</p>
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
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Measure it yourself</h2>
      <p>This script streams one answer and measures TTFT, total time and decode speed. Run it many times (and with several users at once) to get percentiles. It works with any OpenAI-compatible server: an API, Ollama, llama.cpp or vLLM.</p>
<pre class="output" data-lang="python"><code>import time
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
