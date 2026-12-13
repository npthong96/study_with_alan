---
title: "Set Up Ollama and Call a Local Model"
description: "Setup guide: install Ollama, pull and run an open model, call it with curl, the openai SDK and the ollama library, set the context length, and fix the common problems."
date: 2026-12-13
topic: "Setup"
num: 2
kind: "guide"
label: "Setup - Ollama"
tags:
  - "Setup"
readingTime: 12
intro: "Ollama runs open models such as Qwen, Llama and Gemma on your own computer, for free and without sending data anywhere. It also gives you an API on <code>localhost</code> that speaks the same format as OpenAI. Most practices in this course use it. This guide installs it, makes your first calls, and fixes the one setting that surprises almost everyone: the context length. It takes about 30 minutes, plus download time."
objectives:
  - "Install Ollama, pull a model and chat with it in the terminal."
  - "Call the local API with curl, with the openai SDK and with the ollama Python library."
  - "Check and raise the context length so long prompts are not cut silently."
  - "Find and fix the common problems: server not running, model not found, running on the CPU."
quiz:
  - question: "Which base_url do you give the openai SDK to call Ollama?"
    options:
      - "https://api.openai.com/v1"
      - "http://localhost:11434/v1"
      - "http://localhost:11434/api/chat"
      - "http://localhost:8000"
    answer: 1
    explanation: "Ollama listens on port 11434. Its OpenAI-compatible API is under /v1; /api/... is Ollama's own (native) API."
  - question: "You send a 10,000-token document to a model in Ollama and the answer ignores the start of it. What is the most likely cause?"
    options:
      - "The model is too small"
      - "The temperature is too high"
      - "Ollama's context length is smaller than the prompt (often 4,096 by default), so the prompt was cut"
      - "Streaming was switched on"
    answer: 2
    explanation: "Ollama does not use the model's full context by default. Check the CONTEXT column of ollama ps, and raise it with OLLAMA_CONTEXT_LENGTH or num_ctx."
  - question: "ollama ps shows \"100% CPU\" on a machine with a GPU. What does it tell you?"
    options:
      - "Everything is fine; the CPU is faster"
      - "The model (with its context) does not fit in GPU memory or the GPU is not used, so it will be slow; try a smaller model, a smaller context or check the GPU driver"
      - "The model is still downloading"
      - "The server is not running"
    answer: 1
    explanation: "The PROCESSOR column shows where the model runs. Partly or fully on the CPU means much slower generation."
references:
  - "<a href=\"https://ollama.com/download\">Download Ollama</a> and the <a href=\"https://ollama.com/library\">model library</a>."
  - "<a href=\"https://github.com/ollama/ollama/blob/main/docs/api.md\">Ollama API reference</a> (native <code>/api/chat</code>, options, <code>keep_alive</code>)."
  - "<a href=\"https://github.com/ollama/ollama/blob/main/docs/openai.md\">Ollama OpenAI compatibility</a>."
  - "<a href=\"https://github.com/ollama/ollama/blob/main/docs/faq.md\">Ollama FAQ</a>: context length, server settings, GPU use, network access."
  - "<a href=\"https://github.com/ollama/ollama-python\">ollama-python on GitHub</a>."
---

<section class="chapter" id="section-1">
<h2>1. What you need</h2>
<p>Ollama works on Linux, macOS and Windows. A GPU makes it much faster, but small models also run on a CPU. Rough memory needs for the 4-bit models Ollama downloads (LLM Basics - 12):</p>
<table>
  <thead><tr><th>Model</th><th>Download</th><th>Good for</th></tr></thead>
  <tbody>
    <tr><td><code>qwen2.5:1.5b</code></td><td>about 1 GB</td><td>quick tests on any laptop; weak at facts</td></tr>
    <tr><td><code>qwen2.5:7b</code></td><td>about 4.7 GB</td><td>the default model of this course; needs about 6 GB of GPU memory or 8 GB of RAM</td></tr>
    <tr><td><code>qwen2.5:14b</code></td><td>about 9 GB</td><td>better quality if you have 12 GB or more</td></tr>
  </tbody>
</table>
<p>Memory also grows with the context length, because of the KV cache (LLM Basics - 4).</p>
</section>
<section class="chapter" id="section-2">
<h2>2. Install Ollama</h2>
<ul>
  <li><strong>macOS and Windows:</strong> download the app from <a href="https://ollama.com/download">ollama.com/download</a> and start it. It runs in the background.</li>
  <li><strong>Linux:</strong> the official script installs Ollama and a <code>systemd</code> service that starts with your computer. Read a script before you pipe it to <code>sh</code>.</li>
</ul>
<pre class="output"><code>curl -fsSL https://ollama.com/install.sh | sh
# Check: the program and the server
ollama --version
curl http://localhost:11434/api/version</code></pre>
<p>The second command should print something like <code>{"version":"0.20.3"}</code>. If it says <em>connection refused</em>, see section 8.</p>
</section>
<section class="chapter" id="section-3">
<h2>3. Pull a model and chat in the terminal</h2>
<pre class="output"><code>ollama pull qwen2.5:7b         # download once (use qwen2.5:1.5b on a small machine)
ollama run qwen2.5:7b          # chat; type /bye to leave
ollama list                    # models on disk
ollama ps                      # models in memory: size, CPU/GPU, context, time left
ollama show qwen2.5:7b         # details: parameters, quantization, max context
ollama stop qwen2.5:7b         # free the memory now
ollama rm qwen2.5:1.5b         # delete a model from disk</code></pre>
<p>A loaded model stays in memory for about 5 minutes after the last call, so the next call starts fast. The very first call after that loads the model again and can take several seconds.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. Call the native API with curl</h2>
<p>Ollama's own API is at <code>/api/...</code>. It is useful for quick checks and for Ollama-only settings in <code>options</code>:</p>
<pre class="output"><code>curl http://localhost:11434/api/chat -d '{
  "model": "qwen2.5:7b",
  "messages": [{"role": "user", "content": "Xin chào! Bạn là ai? Trả lời một câu."}],
  "stream": false,
  "options": {"temperature": 0, "num_ctx": 8192},
  "keep_alive": "30m"
}'</code></pre>
<p>The answer is JSON with <code>message.content</code>, <code>done_reason</code>, the token counts <code>prompt_eval_count</code> and <code>eval_count</code>, and times in <strong>nanoseconds</strong> (<code>total_duration</code>, <code>eval_duration</code>). Without <code>"stream": false</code>, you get one JSON line per token.</p>
</section>
<section class="chapter" id="section-5">
<h2>5. Call it from Python with the openai SDK</h2>
<p>This is how the course calls local models: the same code as <a href="../setup-openai-api/">Setup - OpenAI API</a>, with a different <code>base_url</code>. Ollama does not check the key, but the SDK needs one, so any text works.</p>
<pre class="output"><code>pip install openai</code></pre>
<pre class="output"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # the key is not checked
MODEL = "qwen2.5:7b"
<span></span>
print([m.id for m in client.models.list().data])      # models you have pulled
<span></span>
resp = client.chat.completions.create(
    model=MODEL,
    messages=[
        {"role": "system", "content": "You are a helpful assistant. Answer in Vietnamese."},
        {"role": "user", "content": "Giải thích token là gì trong một câu."},
    ],
    temperature=0, max_tokens=80,
)
print(resp.choices[0].message.content)
print(resp.usage.prompt_tokens, resp.usage.completion_tokens, resp.choices[0].finish_reason)
<span></span>
# Streaming works the same way as with OpenAI
stream = client.chat.completions.create(
    model=MODEL, messages=[{"role": "user", "content": "Count from 1 to 5."}], stream=True,
)
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)
print()
<span></span>
# Log-probabilities (LLM Basics - 10)
r = client.chat.completions.create(
    model=MODEL, messages=[{"role": "user", "content": "Is Hanoi in Vietnam? Answer yes or no."}],
    temperature=0, max_tokens=3, logprobs=True, top_logprobs=2,
)
for t in r.choices[0].logprobs.content[0].top_logprobs:
    print(t.token, round(t.logprob, 3))</code></pre>
<p>A small surprise from our test: <code>qwen2.5:1.5b</code> answered <strong>“No”</strong> to “Is Hanoi in Vietnam?”, and was confident about it: “No” had a log-probability of about −0.1, “Yes” about −2. Small models are fast, but check their facts (LLM Basics - 8).</p>
<p>Calling a model name you have not pulled raises <code>openai.NotFoundError</code> (404).</p>
</section>
<section class="chapter" id="section-6">
<h2>6. The ollama Python library (optional)</h2>
<p>The <code>ollama</code> package calls the native API. Use it when you need Ollama-only things, such as <code>num_ctx</code> for one request or the list of loaded models:</p>
<pre class="output"><code>import ollama          # pip install ollama
<span></span>
r = ollama.chat(
    model="qwen2.5:7b",
    messages=[{"role": "user", "content": "Say hi in Vietnamese."}],
    options={"temperature": 0, "num_ctx": 8192},
)
print(r.message.content, r.prompt_eval_count, r.eval_count)
print([m.model for m in ollama.list().models])                  # on disk
print([(m.model, m.size_vram) for m in ollama.ps().models])     # in memory</code></pre>
</section>
<section class="chapter" id="section-7">
<h2>7. The context length: check it, then raise it</h2>
<p>Ollama does <strong>not</strong> give a model its full context by default. On our test machine, <code>qwen2.5:1.5b</code> supports 32,768 tokens (<code>ollama show</code>), but a call through <code>/v1</code> loaded it with only <strong>4,096</strong>:</p>
<pre class="output"><code>$ ollama ps
NAME            ID              SIZE      PROCESSOR    CONTEXT    UNTIL
qwen2.5:1.5b    65ec06548149    1.4 GB    100% GPU     4096       4 minutes from now</code></pre>
<p>A longer prompt is <strong>cut without an error</strong>: the model simply never sees part of it. For long documents (RAG, extraction, agents), raise the context in one of three ways:</p>
<ol>
  <li><strong>For every model, on the server:</strong> set the environment variable <code>OLLAMA_CONTEXT_LENGTH</code>. On Linux with systemd: <code>sudo systemctl edit ollama</code>, add the two lines below, then <code>sudo systemctl restart ollama</code>.
<pre class="output"><code>[Service]
Environment="OLLAMA_CONTEXT_LENGTH=16384"</code></pre></li>
  <li><strong>For one request:</strong> <code>"options": {"num_ctx": 16384}</code> in the native API or the <code>ollama</code> library. The OpenAI-compatible <code>/v1</code> API has no such field.</li>
  <li><strong>For one model name:</strong> make a variant with a Modelfile, then use <code>qwen2.5-16k</code> as the model name, also from the openai SDK.
<pre class="output"><code># Modelfile
FROM qwen2.5:7b
PARAMETER num_ctx 16384</code></pre>
<pre class="output"><code>ollama create qwen2.5-16k -f Modelfile</code></pre></li>
</ol>
<p>A bigger context needs more memory. After the change, check the <code>CONTEXT</code> and <code>PROCESSOR</code> columns of <code>ollama ps</code> again.</p>
</section>
<section class="chapter" id="section-8">
<h2>8. Common problems</h2>
<table>
  <thead><tr><th>What you see</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td><em>connection refused</em> on port 11434</td><td>the server is not running</td><td>Linux: <code>systemctl status ollama</code>, or run <code>ollama serve</code> in a terminal; macOS/Windows: start the app</td></tr>
    <tr><td>404 / <em>model not found</em></td><td>the model is not pulled, or the name is misspelled</td><td><code>ollama list</code>, then <code>ollama pull</code></td></tr>
    <tr><td>very slow; <code>ollama ps</code> shows CPU</td><td>model plus context too big for the GPU, or no GPU driver</td><td>a smaller model or context; check <code>nvidia-smi</code></td></tr>
    <tr><td>the first call takes many seconds</td><td>the model is loading into memory</td><td>send a short warm-up call; use <code>keep_alive</code></td></tr>
    <tr><td>long prompts are partly ignored</td><td>context length too small</td><td>section 7</td></tr>
  </tbody>
</table>
<p class="note"><strong>Keep the API private.</strong> By default Ollama only listens on <code>127.0.0.1</code> (your own computer). Setting <code>OLLAMA_HOST=0.0.0.0</code> opens it to your network, and it has no password. Never open port 11434 to the internet.</p>
</section>
<section class="chapter" id="section-9">
<h2>9. Check yourself</h2>
<p>Your setup is ready when:</p>
<ul>
  <li><code>curl http://localhost:11434/api/version</code> prints a version;</li>
  <li><code>ollama run qwen2.5:7b</code> answers a Vietnamese question;</li>
  <li>the Python script from section 5 prints an answer, the token counts and the streamed text;</li>
  <li><code>ollama ps</code> shows the model on the GPU (if you have one), and you know its context length.</li>
</ul>
</section>
<section class="chapter" id="section-10">
<h2>Key takeaways</h2>
<ul>
  <li>Ollama runs open models locally and serves them on <code>http://localhost:11434</code>.</li>
  <li>Use the openai SDK with <code>base_url="http://localhost:11434/v1"</code>: the same code then works with OpenAI and with local models.</li>
  <li><code>ollama ps</code> is your dashboard: memory, CPU or GPU, context length.</li>
  <li>The default context is often only 4,096 tokens, and longer prompts are cut silently. Raise it with <code>OLLAMA_CONTEXT_LENGTH</code>, <code>num_ctx</code> or a Modelfile.</li>
  <li>Keep the server on <code>127.0.0.1</code>; it has no password.</li>
</ul>
</section>
