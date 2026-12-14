---
title: "Count the Token Tax and Size the KV Cache"
description: "Small practice for Lesson 1: measure the Vietnamese token tax with your local model, predict the KV cache memory for different window sizes, and check your prediction with ollama ps."
date: 2026-12-13
topic: "LLM Basics"
num: 4
kind: "practice"
label: "Practice - Lesson 1"
tags:
  - "LLM Basics"
readingTime: 8
intro: "This short practice puts LLM Basics - 1 and 4 together, using only the local model from Setup - Ollama. You measure how many more tokens Vietnamese needs, predict how much memory a bigger context window costs, and check the number on your own machine. It takes about an hour and runs on a laptop without a big GPU."
objectives:
  - "Measure the Vietnamese token tax with usage.prompt_tokens, without the chat template overhead."
  - "Predict KV cache memory for a window size with the formula from LLM Basics - 4."
  - "Check the prediction with named window copies and ollama ps."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. The task</h2>
<p>You will answer two questions with your own numbers:</p>
<ol>
  <li><strong>Token tax:</strong> how many more tokens does Vietnamese need than English with your local model? (LLM Basics - 1)</li>
  <li><strong>Memory:</strong> how much extra memory does a bigger context window cost, and does your prediction match what Ollama really uses? (LLM Basics - 4)</li>
</ol>
<p><strong>What you need:</strong> Ollama with <code>qwen2.5:1.5b</code> (<a href="../setup-ollama/">Setup - Ollama</a>), the <code>openai</code> package, and the named window copies <code>qwen-ctx4096</code> and <code>qwen-ctx32768</code> from LLM Basics - 4, section 2. No GPU is needed.</p>
<p>Write 10 pairs of Vietnamese sentences and their English translations: short and long, everyday and technical, with and without numbers. Here are three to start:</p>
<pre class="output" data-lang="python"><code>PAIRS = [
    ("Hôm nay trời mưa rất to.", "It is raining very hard today."),
    ("Tôi muốn đặt một bàn cho bốn người lúc bảy giờ tối.", "I want to book a table for four people at seven p.m."),
    ("Giao hàng nhanh nhưng sản phẩm bị trầy xước.", "Delivery was fast but the product was scratched."),
]</code></pre>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Steps</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")</code>: a client for your local Ollama server (Setup - Ollama).</li>
  <li><code>client.chat.completions.create(model=..., messages=[...], max_tokens=...)</code>: send messages, get one answer (Setup - Ollama).</li>
  <li><code>r.usage.prompt_tokens</code>: how many tokens went in, chat template included (Setup - Ollama, LLM Basics - 4).</li>
  <li><code>max_tokens=1</code>: stop after one answer token, so the call is fast and cheap (Setup - Ollama).</li>
  <li>Modelfile with <code>PARAMETER num_ctx N</code> + <code>ollama create qwen-ctxN</code>: a named copy with a fixed window size (LLM Basics - 4).</li>
  <li><code>ollama ps</code>: models in memory, with <code>SIZE</code> (memory used) and <code>CONTEXT</code> (window in use) (Setup - Ollama).</li>
  <li><code>KV bytes = 2 × layers × kv_heads × head_dim × bytes_per_number × tokens</code>; <code>qwen2.5:1.5b</code> has 28 layers, 2 KV heads, head size 128 (LLM Basics - 4).</li>
</ul>
</div>
<h3>Part 1: the token tax</h3>
<ol>
  <li>Write a function <code>count(text)</code> that sends <code>text</code> as the only <code>user</code> message to <code>qwen2.5:1.5b</code> and returns <code>r.usage.prompt_tokens</code>.</li>
  <li>The count includes the chat template (role markers and Qwen's default system message). Measure this <strong>overhead</strong> once with a one-token text such as <code>"."</code>, and subtract it from every count.</li>
  <li>For all 10 pairs, add up the Vietnamese tokens and the English tokens. The <strong>token tax</strong> = Vietnamese tokens ÷ English tokens.</li>
  <li>If 1,000 requests in English cost $1, what would the same 1,000 requests in Vietnamese cost? How much less Vietnamese text fits in a 4,096-token window?</li>
</ol>
<details class="lab">
  <summary>Hint for Part 1</summary>
  <div class="demo"><p>Use <code>max_tokens=1</code>: you only need the input count, not an answer. The overhead for one message is the same for every text, so <code>count(text) - overhead</code> is the number of tokens of the text alone.</p></div>
</details>
<h3>Part 2: the KV cache</h3>
<ol>
  <li>Use the formula to predict the KV cache of <code>qwen2.5:1.5b</code> at 4,096 and at 32,768 tokens, in 16-bit numbers. Write down the <strong>difference</strong> in MiB.</li>
  <li>Send one short message to <code>qwen-ctx4096</code>, then run <code>ollama ps</code> and note the <code>SIZE</code>.</li>
  <li>Do the same with <code>qwen-ctx32768</code>. Compare the measured difference with your predicted one.</li>
  <li>Do the same prediction for a bigger model (Qwen2.5-7B: 28 layers, 4 KV heads, head size 128) at 128K tokens. Would it fit next to the model weights on your machine?</li>
</ol>
<details class="lab">
  <summary>Hint for Part 2</summary>
  <div class="demo"><p>Compare the <strong>difference</strong> between the two sizes, not the sizes themselves: both include the same model weights (about 1 GB). <code>ollama ps</code> shows decimal GB (1 GB = 1,000,000,000 bytes), while your formula gives MiB (1 MiB = 1,048,576 bytes). If both copies are loaded at once, run <code>ollama stop qwen-ctx4096</code> before you load the second one, so you can read each size alone.</p></div>
</details>
<h3>Write it up</h3>
<p>Write four lines: the token tax, what it means for cost and for how much text fits in the window, your predicted and measured KV cache difference, and whether a 7B model at 128K would fit on your machine.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Check yourself</h2>
<p>You are done when you have:</p>
<ul>
  <li>a token tax number from 10 pairs, with the template overhead removed;</li>
  <li>a predicted and a measured KV cache difference that are close (within about 10–15%);</li>
  <li>a sentence on what a long context costs in memory.</li>
</ul>
<p>What to expect (example numbers; yours will differ):</p>
<ul>
  <li>The token tax with Qwen2.5 is usually between 1.3× and 1.6×. The same Vietnamese request costs more and fills the window faster.</li>
  <li><code>qwen2.5:1.5b</code> needs 28 KiB per token: 112 MiB at 4,096 tokens and 896 MiB at 32,768 tokens, so the difference is 784 MiB (about 0.82 GB). <code>ollama ps</code> usually shows a slightly bigger difference, because Ollama also reserves some working memory that grows with the window.</li>
  <li>Qwen2.5-7B needs 56 KiB per token, so 7 GiB at 128K tokens, on top of about 4.7 GB of weights. That is more than many laptops can give.</li>
</ul>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Solution sketch</h2>
<p>Try it yourself first. Open this only if you get stuck.</p>
<details class="lab">
  <summary>Show a solution sketch</summary>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
<span></span>
# --- Part 1: token tax ---
def count(text: str, model: str = "qwen2.5:1.5b") -&gt; int:
    r = client.chat.completions.create(
        model=model, messages=[{"role": "user", "content": text}], max_tokens=1)
    return r.usage.prompt_tokens
<span></span>
overhead = count(".") - 1          # "." is one token; the rest is the chat template
print("template overhead:", overhead, "tokens")
<span></span>
vi = sum(count(v) - overhead for v, _ in PAIRS)
en = sum(count(e) - overhead for _, e in PAIRS)
print(f"vi={vi}  en={en}  tax={vi / en:.2f}x")
<span></span>
# --- Part 2: KV cache prediction ---
def kv_cache_bytes(layers, kv_heads, head_dim, tokens, bytes_per_number=2):
    return 2 * layers * kv_heads * head_dim * bytes_per_number * tokens
<span></span>
qwen = dict(layers=28, kv_heads=2, head_dim=128)
small = kv_cache_bytes(**qwen, tokens=4_096)
big = kv_cache_bytes(**qwen, tokens=32_768)
print(f"4K: {small / 2**20:.0f} MiB, 32K: {big / 2**20:.0f} MiB, "
      f"difference: {(big - small) / 2**20:.0f} MiB = {(big - small) / 1e9:.2f} GB")
<span></span>
qwen7b = dict(layers=28, kv_heads=4, head_dim=128)
print(f"Qwen2.5-7B at 128K: {kv_cache_bytes(**qwen7b, tokens=131_072) / 2**30:.1f} GiB")
<span></span>
# load each window copy once, then read ollama ps in a terminal
for model in ["qwen-ctx4096", "qwen-ctx32768"]:
    client.chat.completions.create(
        model=model, messages=[{"role": "user", "content": "Hi"}], max_tokens=1)</code></pre>
<p>Example output, with the 10 pairs from one run; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>template overhead: 30 tokens
vi=212  en=147  tax=1.44x
4K: 112 MiB, 32K: 896 MiB, difference: 784 MiB = 0.82 GB
Qwen2.5-7B at 128K: 7.0 GiB</code></pre>
<p>Then, in a terminal (example output):</p>
<pre class="output" data-lang="shellsession"><code>$ ollama ps
NAME                    ID              SIZE      PROCESSOR    CONTEXT    UNTIL
qwen-ctx32768:latest    66eb39c3ce59    2.1 GB    100% GPU     32768      4 minutes from now
qwen-ctx4096:latest     0fb13e640188    1.2 GB    100% GPU     4096       4 minutes from now</code></pre>
<p>Here the measured difference is 2.1 − 1.2 = 0.9 GB, close to the predicted 0.82 GB. The small extra is Ollama's working memory, which also grows with the window. On a Mac, <code>PROCESSOR</code> shows GPU because Apple chips share memory between the CPU and the GPU.</p>
</details>
</section>
