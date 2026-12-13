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
readingTime: 25
intro: "Ollama runs open models such as Qwen, Llama and Gemma on your own computer, for free and without sending data anywhere. It also gives you an API on <code>localhost</code> that speaks the same format as OpenAI. Most practices in this course use it. This guide installs it, makes your first calls, and fixes the one setting that surprises almost everyone: the context length. It takes about 30 minutes, plus download time."
objectives:
  - "Explain what Ollama is, why to use it, and how it differs from the OpenAI API and SDK."
  - "Install Ollama, pull a model and chat with it in the terminal."
  - "Explain the role and content of each message, and practise the API with open exercises."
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
---

<section class="chapter" id="section-1">
<h2>1. What Ollama is and why we use it</h2>
<p><strong>Ollama</strong> is a free program that runs open language models (Qwen, Llama, Gemma, Mistral and many more) <strong>on your own computer</strong>. It does three jobs for you:</p>
<ul>
  <li><strong>Downloads models</strong> with one command, already compressed to about 4 bits so they fit in normal memory (LLM Basics - 12).</li>
  <li><strong>Runs them</strong> on your GPU if you have one, or on the CPU if not. Inside, it uses llama.cpp.</li>
  <li><strong>Serves an API</strong> on <code>http://localhost:11434</code>, so your code can call the model the same way it calls a cloud model.</li>
</ul>
<figure>
  <svg viewBox="0 0 640 170" role="img" aria-labelledby="ollama-flow-title" style="width:100%;height:auto;font-family:system-ui,sans-serif">
    <title id="ollama-flow-title">The same Python code with the openai SDK can send requests to two servers: the OpenAI API in the cloud, or Ollama running on your own computer. Only the base URL changes.</title>
    <rect x="10" y="50" width="180" height="70" rx="8" fill="none" stroke="currentColor" />
    <text x="100" y="82" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">Your Python code</text>
    <text x="100" y="104" text-anchor="middle" font-size="12" fill="currentColor">openai SDK (client)</text>
    <rect x="440" y="10" width="190" height="60" rx="8" fill="none" stroke="currentColor" />
    <text x="535" y="36" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">OpenAI API (cloud)</text>
    <text x="535" y="56" text-anchor="middle" font-size="12" fill="currentColor">api.openai.com · paid</text>
    <rect x="440" y="100" width="190" height="60" rx="8" fill="none" stroke="#a35c00" stroke-width="2" />
    <text x="535" y="126" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">Ollama (your computer)</text>
    <text x="535" y="146" text-anchor="middle" font-size="12" fill="currentColor">localhost:11434 · free</text>
    <line x1="195" y1="75" x2="432" y2="42" stroke="#1d6b57" stroke-width="2" />
    <polygon points="431,37 440,41 433,47" fill="#1d6b57" />
    <line x1="195" y1="95" x2="432" y2="128" stroke="#a35c00" stroke-width="2" />
    <polygon points="433,123 440,129 431,133" fill="#a35c00" />
    <text x="300" y="112" text-anchor="middle" font-size="12" fill="currentColor">same code,</text>
    <text x="300" y="128" text-anchor="middle" font-size="12" fill="currentColor">different base_url</text>
  </svg>
  <figcaption>Figure 1. The openai SDK is the client. OpenAI's cloud and Ollama are two servers it can talk to.</figcaption>
</figure>
<h3>Why use Ollama</h3>
<ul>
  <li><strong>Free.</strong> No price per token. Run 10,000 test calls and pay only for electricity.</li>
  <li><strong>Private.</strong> Your data never leaves your computer. This matters for company documents, customer data or anything under data rules.</li>
  <li><strong>Works offline</strong> once the model is downloaded.</li>
  <li><strong>Many open models to try.</strong> Switch between sizes and families with one command, and compare them on your own task.</li>
  <li><strong>You learn how serving works.</strong> You see memory use, speed in tokens per second and the context length yourself, which the lessons measure.</li>
</ul>
<h3>Ollama compared with the OpenAI API and SDK</h3>
<p>These are not the same kind of tool. The <strong>openai SDK</strong> is a Python <em>client</em> library: it only sends requests and reads answers. <strong>Ollama</strong> is a <em>server</em> that runs the model. The <strong>OpenAI API</strong> is OpenAI's own server in the cloud. Because Ollama understands the OpenAI request format, the openai SDK can talk to either server (section 6).</p>
<table>
  <thead><tr><th></th><th>Ollama (local)</th><th>OpenAI API (cloud)</th></tr></thead>
  <tbody>
    <tr><td>Where the model runs</td><td>your computer</td><td>OpenAI's GPUs</td></tr>
    <tr><td>Cost</td><td>free (your hardware and electricity)</td><td>pay per input and output token</td></tr>
    <tr><td>Privacy</td><td>data stays on your machine</td><td>data is sent to OpenAI</td></tr>
    <tr><td>Quality</td><td>good for small and medium tasks; limited by your memory</td><td>the strongest models</td></tr>
    <tr><td>Speed</td><td>depends on your GPU or CPU</td><td>fast and steady, plus network time</td></tr>
    <tr><td>Setup</td><td>install, download models (GBs)</td><td>create an account and an API key</td></tr>
    <tr><td>Key needed</td><td>no (any text works)</td><td>yes, a secret key</td></tr>
    <tr><td>Address (<code>base_url</code>)</td><td><code>http://localhost:11434/v1</code></td><td>the default, no need to set it</td></tr>
  </tbody>
</table>
<p class="note"><strong>Simple rule:</strong> build and test with Ollama for free, then compare with a cloud model through the API when you need the best quality. The same openai SDK code works for both: see <a href="../setup-openai-api/">Setup - OpenAI API</a>.</p>
</section>
<section class="chapter" id="section-2">
<h2>2. What you need</h2>
<p>Ollama works on Linux, macOS and Windows. A GPU makes it much faster, but small models also run on a CPU. Rough memory needs for the 4-bit models Ollama downloads (LLM Basics - 12):</p>
<table>
  <thead><tr><th>Model</th><th>Download</th><th>Good for</th></tr></thead>
  <tbody>
    <tr><td><code>qwen2.5:1.5b</code></td><td>about 1 GB</td><td>quick tests on any laptop; used in the examples of this guide; weak at facts</td></tr>
    <tr><td><code>qwen2.5:7b</code></td><td>about 4.7 GB</td><td>the default model of this course; needs about 6 GB of GPU memory or 8 GB of RAM</td></tr>
    <tr><td><code>qwen2.5:14b</code></td><td>about 9 GB</td><td>better quality if you have 12 GB or more</td></tr>
  </tbody>
</table>
<p>Memory also grows with the context length, because of the KV cache (LLM Basics - 4).</p>
</section>
<section class="chapter" id="section-3">
<h2>3. Install Ollama</h2>
<ul>
  <li><strong>macOS and Windows:</strong> download the app from <a href="https://ollama.com/download">ollama.com/download</a> and start it. It runs in the background.</li>
  <li><strong>Linux:</strong> the official script installs Ollama and a <code>systemd</code> service that starts with your computer. Read a script before you pipe it to <code>sh</code>.</li>
</ul>
<pre class="output" data-lang="bash"><code>curl -fsSL https://ollama.com/install.sh | sh
# Check: the program and the server
ollama --version
curl http://localhost:11434/api/version</code></pre>
<p>The second command should print something like <code>{"version":"0.20.3"}</code>. If it says <em>connection refused</em>, see section 9.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. Pull a model and chat in the terminal</h2>
<pre class="output" data-lang="bash"><code>ollama pull qwen2.5:1.5b       # download once (about 1 GB; use qwen2.5:7b for better answers)
ollama run qwen2.5:1.5b        # chat; type /bye to leave
ollama list                    # models on disk
ollama ps                      # models in memory: size, CPU/GPU, context, time left
ollama show qwen2.5:1.5b       # details: parameters, quantization, max context
ollama stop qwen2.5:1.5b       # free the memory now
ollama rm qwen2.5:7b           # delete a model from disk</code></pre>
<p>A loaded model stays in memory for about 5 minutes after the last call, so the next call starts fast. The very first call after that loads the model again and can take several seconds.</p>
</section>
<section class="chapter" id="section-5">
<h2>5. Call the native API with curl</h2>
<p>Ollama's own API is at <code>/api/...</code>. It is useful for quick checks and for Ollama-only settings in <code>options</code>:</p>
<pre class="output" data-lang="bash"><code>curl http://localhost:11434/api/chat -d '{
  "model": "qwen2.5:1.5b",
  "messages": [{"role": "user", "content": "Xin chào! Bạn là ai? Trả lời một câu."}],
  "stream": false,
  "options": {"temperature": 0, "num_ctx": 8192},
  "keep_alive": "30m"
}'</code></pre>
<p>The answer is JSON with <code>message.content</code>, <code>done_reason</code>, the token counts <code>prompt_eval_count</code> and <code>eval_count</code>, and times in <strong>nanoseconds</strong> (<code>total_duration</code>, <code>eval_duration</code>). Without <code>"stream": false</code>, you get one JSON line per token.</p>
</section>
<section class="chapter" id="section-6">
<h2>6. Call it from Python with the openai SDK</h2>
<p>This is how the course calls local models: the same code as <a href="../setup-openai-api/">Setup - OpenAI API</a>, with a different <code>base_url</code>. Ollama does not check the key, but the SDK needs one, so any text works.</p>
<h3>Why use the OpenAI API format with Ollama?</h3>
<p>Ollama has two APIs: its own <em>native</em> API under <code>/api/...</code> (section 5) and an <strong>OpenAI-compatible</strong> API under <code>/v1/...</code>. This course uses the OpenAI-compatible one, through the <code>openai</code> Python SDK, because:</p>
<ul>
  <li><strong>One code for every model.</strong> The same script talks to Ollama, vLLM, llama.cpp and OpenAI's cloud. To switch, change only <code>base_url</code>, the key and the model name, not your code.</li>
  <li><strong>It is the common standard.</strong> Most providers, tutorials and agent frameworks (LangChain, LlamaIndex, Instructor, the OpenAI Agents SDK…) use this format. What you learn here works almost everywhere.</li>
  <li><strong>Fair comparisons.</strong> The practices compare local and cloud models. With one client, the only thing that changes is the model, so the numbers are fair.</li>
  <li><strong>A well-made client.</strong> The SDK gives you typed responses, streaming, timeouts and automatic retries, so you do not write HTTP code yourself.</li>
</ul>
<p class="note">Use the native <code>/api</code> API (or the <code>ollama</code> library, section 7) only for things that exist only in Ollama, such as pulling models from code or setting <code>keep_alive</code> and <code>num_ctx</code> for one call.</p>
<p>Put all the steps in one file, for example <code>ollama_demo.py</code>, and run it after each step with <code>python ollama_demo.py</code>. Each step adds code at the end of the file and uses the <code>client</code> from step 2. Ollama must be running (section 3) and the model pulled (section 4).</p>
<h3>Step 1: install the SDK</h3>
<pre class="output" data-lang="bash"><code>pip install openai</code></pre>
<h3>Step 2: connect to Ollama and list your models</h3>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # the key is not checked
MODEL = "qwen2.5:1.5b"
<span></span>
print([m.id for m in client.models.list().data])      # models you have pulled</code></pre>
<table>
  <thead><tr><th>Code</th><th>What it does</th></tr></thead>
  <tbody>
    <tr><td><code>OpenAI(base_url=..., api_key=...)</code></td><td>Creates the client. <code>base_url</code> says which server to call: here Ollama on your computer. Without it, the client calls OpenAI's cloud. Ollama ignores the key, but the SDK needs one, so any text works.</td></tr>
    <tr><td><code>client.models.list()</code></td><td>Calls <code>GET /v1/models</code>. Returns the models the server can run; for Ollama, the models you have pulled. <code>.data</code> is the list, and <code>m.id</code> is each model name.</td></tr>
  </tbody>
</table>
<p>You should see something like <code>['qwen2.5:1.5b']</code>. If your model is missing, run <code>ollama pull qwen2.5:1.5b</code>. Calling a model name you have not pulled raises <code>openai.NotFoundError</code> (404).</p>
<h3>Step 3: send a chat request</h3>
<pre class="output" data-lang="python"><code>resp = client.chat.completions.create(
    model=MODEL,
    messages=[
        {"role": "system", "content": "You are a helpful assistant. Answer in Vietnamese."},
        {"role": "user", "content": "Giải thích token là gì trong một câu."},
    ],
    temperature=0, max_tokens=80,
)</code></pre>
<table>
  <thead><tr><th>Code</th><th>What it does</th></tr></thead>
  <tbody>
    <tr><td><code>client.chat.completions.create(...)</code></td><td>Calls <code>POST /v1/chat/completions</code>: sends a conversation and gets the model's next message. It is the main call you will use in every lesson.</td></tr>
    <tr><td><code>model</code></td><td>Which model answers, for example <code>"qwen2.5:1.5b"</code>.</td></tr>
    <tr><td><code>messages</code></td><td>The conversation, as a list of <code>{"role", "content"}</code>. <code>system</code> sets the rules and style; <code>user</code> is the question; <code>assistant</code> holds earlier answers in a longer chat.</td></tr>
    <tr><td><code>temperature</code></td><td>How random the answer is. <code>0</code> picks the most likely token each time (LLM Basics - 6).</td></tr>
    <tr><td><code>max_tokens</code></td><td>The longest answer allowed, in tokens. The model stops there even in the middle of a sentence (LLM Basics - 7).</td></tr>
  </tbody>
</table>
<h3>Step 4: read the answer</h3>
<pre class="output" data-lang="python"><code>print(resp.choices[0].message.content)
print(resp.usage.prompt_tokens, resp.usage.completion_tokens, resp.choices[0].finish_reason)</code></pre>
<table>
  <thead><tr><th>Code</th><th>What it does</th></tr></thead>
  <tbody>
    <tr><td><code>resp.choices[0].message.content</code></td><td>The answer text. <code>choices</code> is a list because the API can return several answers; we ask for one.</td></tr>
    <tr><td><code>resp.usage.prompt_tokens</code>, <code>completion_tokens</code></td><td>How many tokens went in and came out. With a paid API, this is what you pay for.</td></tr>
    <tr><td><code>resp.choices[0].finish_reason</code></td><td>Why the model stopped: <code>"stop"</code> = it finished; <code>"length"</code> = it hit <code>max_tokens</code>, so the answer is cut off.</td></tr>
  </tbody>
</table>
<p>You should see one Vietnamese sentence, then three values: the input tokens, the output tokens and the finish reason (<code>stop</code> if the answer is complete).</p>
<h3>Step 5: stream the answer</h3>
<pre class="output" data-lang="python"><code>stream = client.chat.completions.create(
    model=MODEL, messages=[{"role": "user", "content": "Count from 1 to 5."}], stream=True,
)
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)
print()</code></pre>
<table>
  <thead><tr><th>Code</th><th>What it does</th></tr></thead>
  <tbody>
    <tr><td><code>stream=True</code></td><td>Sends the answer in small pieces as it is generated, instead of all at the end. The call then returns an iterator of <em>chunks</em>. It works the same way as with OpenAI.</td></tr>
    <tr><td><code>chunk.choices[0].delta.content</code></td><td>The new text in one chunk. It can be empty (for example in the last chunk), so the code checks it first. <code>flush=True</code> prints each piece at once.</td></tr>
  </tbody>
</table>
<h3>Step 6: see how sure the model is (log-probabilities)</h3>
<pre class="output" data-lang="python"><code>r = client.chat.completions.create(
    model=MODEL, messages=[{"role": "user", "content": "Is Hanoi in Vietnam? Answer yes or no."}],
    temperature=0, max_tokens=3, logprobs=True, top_logprobs=2,
)
for t in r.choices[0].logprobs.content[0].top_logprobs:
    print(t.token, round(t.logprob, 3))</code></pre>
<table>
  <thead><tr><th>Code</th><th>What it does</th></tr></thead>
  <tbody>
    <tr><td><code>logprobs=True</code>, <code>top_logprobs=2</code></td><td>Also return the log-probability of each answer token and of the 2 most likely tokens at each step: a measure of how sure the model was (LLM Basics - 10).</td></tr>
    <tr><td><code>r.choices[0].logprobs.content[0].top_logprobs</code></td><td>The top tokens for the <em>first</em> answer token. Each item has <code>.token</code> (the text) and <code>.logprob</code> (0 = certain; more negative = less likely).</td></tr>
  </tbody>
</table>
<p>A small surprise from our test: <code>qwen2.5:1.5b</code> answered <strong>“No”</strong> to “Is Hanoi in Vietnam?”, and was confident about it: “No” had a log-probability of about −0.1, “Yes” about −2. Small models are fast, but check their facts (LLM Basics - 8).</p>
</section>
<section class="chapter" id="section-7">
<h2>7. The ollama Python library (optional)</h2>
<p>The <code>ollama</code> package calls the native API. Use it when you need Ollama-only things, such as <code>num_ctx</code> for one request or the list of loaded models:</p>
<pre class="output" data-lang="python"><code>import ollama          # pip install ollama
<span></span>
r = ollama.chat(
    model="qwen2.5:1.5b",
    messages=[{"role": "user", "content": "Say hi in Vietnamese."}],
    options={"temperature": 0, "num_ctx": 8192},
)
print(r.message.content, r.prompt_eval_count, r.eval_count)
print([m.model for m in ollama.list().models])                  # on disk
print([(m.model, m.size_vram) for m in ollama.ps().models])     # in memory</code></pre>
</section>
<section class="chapter" id="section-8">
<h2>8. The context length: check it, then raise it</h2>
<p>Ollama does <strong>not</strong> give a model its full context by default. On our test machine, <code>qwen2.5:1.5b</code> supports 32,768 tokens (<code>ollama show</code>), but a call through <code>/v1</code> loaded it with only <strong>4,096</strong>:</p>
<pre class="output" data-lang="shellsession"><code>$ ollama ps
NAME            ID              SIZE      PROCESSOR    CONTEXT    UNTIL
qwen2.5:1.5b    65ec06548149    1.4 GB    100% GPU     4096       4 minutes from now</code></pre>
<p>A longer prompt is <strong>cut without an error</strong>: the model simply never sees part of it. For long documents (RAG, extraction, agents), raise the context in one of three ways:</p>
<ol>
  <li><strong>For every model, on the server:</strong> set the environment variable <code>OLLAMA_CONTEXT_LENGTH</code>. On Linux with systemd: <code>sudo systemctl edit ollama</code>, add the two lines below, then <code>sudo systemctl restart ollama</code>.
<pre class="output" data-lang="ini"><code>[Service]
Environment="OLLAMA_CONTEXT_LENGTH=16384"</code></pre></li>
  <li><strong>For one request:</strong> <code>"options": {"num_ctx": 16384}</code> in the native API or the <code>ollama</code> library. The OpenAI-compatible <code>/v1</code> API has no such field.</li>
  <li><strong>For one model name:</strong> make a variant with a Modelfile, then use <code>qwen2.5-16k</code> as the model name, also from the openai SDK.
<pre class="output" data-lang="dockerfile"><code># Modelfile
FROM qwen2.5:1.5b
PARAMETER num_ctx 16384</code></pre>
<pre class="output" data-lang="bash"><code>ollama create qwen2.5-16k -f Modelfile</code></pre></li>
</ol>
<p>A bigger context needs more memory. After the change, check the <code>CONTEXT</code> and <code>PROCESSOR</code> columns of <code>ollama ps</code> again.</p>
</section>
<section class="chapter" id="section-9">
<h2>9. Common problems</h2>
<table>
  <thead><tr><th>What you see</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td><em>connection refused</em> on port 11434</td><td>the server is not running</td><td>Linux: <code>systemctl status ollama</code>, or run <code>ollama serve</code> in a terminal; macOS/Windows: start the app</td></tr>
    <tr><td>404 / <em>model not found</em></td><td>the model is not pulled, or the name is misspelled</td><td><code>ollama list</code>, then <code>ollama pull</code></td></tr>
    <tr><td>very slow; <code>ollama ps</code> shows CPU</td><td>model plus context too big for the GPU, or no GPU driver</td><td>a smaller model or context; check <code>nvidia-smi</code></td></tr>
    <tr><td>the first call takes many seconds</td><td>the model is loading into memory</td><td>send a short warm-up call; use <code>keep_alive</code></td></tr>
    <tr><td>long prompts are partly ignored</td><td>context length too small</td><td>section 8</td></tr>
  </tbody>
</table>
<p class="note"><strong>Keep the API private.</strong> By default Ollama only listens on <code>127.0.0.1</code> (your own computer). Setting <code>OLLAMA_HOST=0.0.0.0</code> opens it to your network, and it has no password. Never open port 11434 to the internet.</p>
</section>
<section class="chapter" id="section-10">
<h2>10. When you finish: free memory, GPU and disk</h2>
<p>A loaded model can hold several GB of GPU memory or RAM, and every downloaded model takes GBs of disk. Do these steps when you finish a study session. Go only as far as you need.</p>
<h3>Step 1: stop your scripts</h3>
<p>Press <kbd>Ctrl</kbd>+<kbd>C</kbd> in any terminal where a Python script or <code>ollama run</code> is still working (in <code>ollama run</code> you can also type <code>/bye</code>). Then leave the virtual environment:</p>
<pre class="output" data-lang="bash"><code>deactivate</code></pre>
<h3>Step 2: unload the model (frees GPU memory and RAM)</h3>
<p>Ollama unloads a model by itself after <strong>5 minutes</strong> without calls. To free the memory now:</p>
<pre class="output" data-lang="bash"><code>ollama ps                      # which models are still in memory?
ollama stop qwen2.5:1.5b       # unload one model now
ollama ps                      # should now be empty</code></pre>
<p>Check that the memory is really free: <code>nvidia-smi</code> on a machine with an NVIDIA GPU, <em>Activity Monitor → Memory</em> on macOS, or <em>Task Manager → Performance</em> on Windows.</p>
<p class="note">If you set <code>keep_alive</code> to a long time (for example <code>"30m"</code> or <code>-1</code> for "forever"), the model stays in memory until that time ends, so use <code>ollama stop</code>. From code, a call with <code>"keep_alive": 0</code> also unloads the model at once.</p>
<h3>Step 3: stop the Ollama server (when you will not use it for a while)</h3>
<p>The server itself uses little memory when no model is loaded, but it starts again with your computer. To stop it:</p>
<table>
  <thead><tr><th>System</th><th>Stop it now</th><th>Do not start with the computer</th></tr></thead>
  <tbody>
    <tr><td>macOS</td><td>Ollama icon in the menu bar → <em>Quit Ollama</em></td><td><em>System Settings → General → Login Items</em>: remove Ollama</td></tr>
    <tr><td>Windows</td><td>Ollama icon in the taskbar tray → <em>Quit Ollama</em></td><td><em>Task Manager → Startup apps</em>: disable Ollama</td></tr>
    <tr><td>Linux (systemd)</td><td><code>sudo systemctl stop ollama</code></td><td><code>sudo systemctl disable ollama</code></td></tr>
    <tr><td>Started with <code>ollama serve</code></td><td><kbd>Ctrl</kbd>+<kbd>C</kbd> in that terminal</td><td>nothing to do</td></tr>
  </tbody>
</table>
<p>Start it again later by opening the app, or with <code>sudo systemctl start ollama</code> on Linux.</p>
<h3>Step 4: free disk space (models you no longer need)</h3>
<p>Unloading a model does <strong>not</strong> delete it. Models stay on disk until you remove them:</p>
<pre class="output" data-lang="bash"><code>ollama list                    # every model on disk, with its size
ollama rm qwen2.5:14b          # delete one model (you can pull it again later)</code></pre>
<p>Models are stored in <code>~/.ollama/models</code> on macOS, <code>/usr/share/ollama/.ollama/models</code> on Linux (when installed as a service) and <code>%USERPROFILE%\.ollama\models</code> on Windows. See the total with <code>du -sh ~/.ollama/models</code>. To keep models on another disk, set <code>OLLAMA_MODELS</code> to a new folder.</p>
<p>Other things that grow over time:</p>
<ul>
  <li><strong>Hugging Face models</strong> used in the practices with <code>transformers</code>: in <code>~/.cache/huggingface/hub</code>, one folder per model. See the sizes with <code>du -sh ~/.cache/huggingface/hub/*</code> and delete the folders of models you no longer need.</li>
  <li><strong>The pip download cache:</strong> <code>pip cache purge</code>.</li>
  <li><strong>A finished project's virtual environment:</strong> delete its <code>.venv</code> folder; recreate it with <code>pip install</code> when you need it again.</li>
</ul>
<table>
  <thead><tr><th>You want to free…</th><th>Do this</th></tr></thead>
  <tbody>
    <tr><td>GPU memory / RAM</td><td><code>ollama stop &lt;model&gt;</code> (or wait 5 minutes)</td></tr>
    <tr><td>everything Ollama uses while running</td><td>quit the app, or <code>sudo systemctl stop ollama</code></td></tr>
    <tr><td>disk space</td><td><code>ollama rm &lt;model&gt;</code>, clear the Hugging Face and pip caches</td></tr>
  </tbody>
</table>
</section>
<section class="chapter" id="section-11">
<h2>11. Check yourself</h2>
<p>Your setup is ready when:</p>
<ul>
  <li><code>curl http://localhost:11434/api/version</code> prints a version;</li>
  <li><code>ollama run qwen2.5:1.5b</code> answers a Vietnamese question;</li>
  <li>the Python script from section 6 prints an answer, the token counts and the streamed text;</li>
  <li><code>ollama ps</code> shows the model on the GPU (if you have one), and you know its context length.</li>
</ul>
</section>
<section class="chapter" id="section-12">
<h2>12. Open exercises</h2>
<p>Now use the API on your own. First, a closer look at <code>messages</code>, the part of every request you will change most.</p>
<h3>The messages structure</h3>
<p><code>messages</code> is a <strong>list</strong>. Each item is one message in the conversation, written as a Python dictionary with two keys:</p>
<ul>
  <li><strong><code>role</code></strong>: <em>who</em> is speaking. It tells the model how to treat the text.</li>
  <li><strong><code>content</code></strong>: <em>what</em> is said: the text of the message.</li>
</ul>
<table>
  <thead><tr><th>Role</th><th>Who writes it</th><th>What it is for</th></tr></thead>
  <tbody>
    <tr><td><code>system</code></td><td>you, the developer</td><td>Rules for the whole conversation: the model's job, style, language and limits. Usually one message, at the start.</td></tr>
    <tr><td><code>user</code></td><td>the person using your app</td><td>Questions and requests.</td></tr>
    <tr><td><code>assistant</code></td><td>the model</td><td>The model's earlier answers. You send them back so the model "remembers" the conversation. You can also write them yourself to show examples (few-shot).</td></tr>
    <tr><td><code>tool</code></td><td>your code</td><td>Results of a tool the model asked to use. You will meet this in the agent lessons.</td></tr>
  </tbody>
</table>
<p>A conversation with two turns looks like this:</p>
<pre class="output" data-lang="python"><code>messages = [
    {"role": "system", "content": "You are a friendly tutor. Answer in one short sentence."},
    {"role": "user", "content": "What is a token?"},
    {"role": "assistant", "content": "A token is a small piece of text, like a word or part of a word."},
    {"role": "user", "content": "Give me an example."},   # "example" of what? The model knows from the history.
]</code></pre>
<p>Three things to remember:</p>
<ul>
  <li><strong>The model has no memory between calls.</strong> Each request is new. To continue a conversation, send the <em>whole</em> history again, with the model's last answer added as an <code>assistant</code> message.</li>
  <li><strong>Order matters.</strong> The model reads the messages from top to bottom, and the last <code>user</code> message is what it answers.</li>
  <li><strong>All messages use tokens.</strong> A long history costs more and can fill the context window (section 8). Inside, the server joins the messages into one text with the model's chat template (LLM Basics - 3).</li>
</ul>
<h3>Exercises</h3>
<p>These exercises have no single right answer. Use <code>qwen2.5:1.5b</code> (or a bigger model if you have the memory), start from the code in section 6, and write down what you notice. Open a hint only if you get stuck.</p>
<h4>Exercise 1: change the system message</h4>
<p>Ask the same question, "What is machine learning?", with three different system messages: a teacher for 10-year-old children, a strict expert who answers in exactly three bullet points, and an assistant that must answer only in Vietnamese. Compare the answers. Which rule does the model follow best, and which does it break?</p>
<details class="lab">
  <summary>Hint</summary>
  <div class="demo"><p>Put the three system messages in a list and loop over it. Keep <code>temperature=0</code> so the only change is the system message.</p></div>
</details>
<h4>Exercise 2: a chatbot that remembers</h4>
<p>Write a small chat program in the terminal. It reads your input with <code>input()</code>, sends the conversation, prints the answer, and stops when you type <code>quit</code>. Tell it your name in the first message, and ask "What is my name?" a few turns later. Then remove the history (send only the last message) and ask again. What changes?</p>
<p>After a few turns, your <code>messages</code> list should look like this. Every turn adds one <code>user</code> message (what you typed) and one <code>assistant</code> message (what the model answered):</p>
<pre class="output" data-lang="python"><code>messages = [
    # set once, at the start
    {"role": "system", "content": "You are a friendly assistant. Answer in one or two short sentences."},
<span></span>
    # turn 1
    {"role": "user", "content": "Hi! My name is Lan and I live in Da Nang."},
    {"role": "assistant", "content": "Nice to meet you, Lan! Da Nang is a beautiful city by the sea."},
<span></span>
    # turn 2
    {"role": "user", "content": "What food is famous there?"},
    {"role": "assistant", "content": "Da Nang is famous for mì Quảng and bánh tráng cuốn thịt heo."},
<span></span>
    # turn 3
    {"role": "user", "content": "Which one is easier to cook at home?"},
    {"role": "assistant", "content": "Bánh tráng cuốn thịt heo is easier: you boil the pork and roll it with herbs."},
<span></span>
    # turn 4: the new question. The model answers it using everything above.
    {"role": "user", "content": "What is my name, and where do I live?"},
]</code></pre>
<p>With the full history, the model can answer "Lan, in Da Nang", because it reads turn 1 again. In turn 3, "Which one" also only makes sense because turn 2 is in the list. If you send only the last <code>user</code> message, the model sees one question with no history, so it cannot know your name.</p>
<details class="lab">
  <summary>Hint</summary>
  <div class="demo"><p>Keep one <code>messages</code> list. After each call, append the user message and then <code>{"role": "assistant", "content": answer}</code>. Print <code>resp.usage.prompt_tokens</code> each turn and watch it grow.</p></div>
</details>
<h4>Exercise 3: teach by example (few-shot)</h4>
<p>Make the model sort Vietnamese product reviews into <code>positive</code>, <code>negative</code> or <code>neutral</code>, and reply with only that one word. First try with only a system message. Then add three example pairs as <code>user</code> / <code>assistant</code> messages before the real review. Test both versions on 10 reviews you write yourself. Which version follows the format better?</p>
<details class="lab">
  <summary>Hint</summary>
  <div class="demo"><p>The example answers are <code>assistant</code> messages you write yourself, for example <code>{"role": "user", "content": "Giao hàng nhanh, rất hài lòng"}</code> followed by <code>{"role": "assistant", "content": "positive"}</code>. Count how many answers are exactly one of the three words.</p></div>
</details>
<h4>Exercise 4: same question, different answers</h4>
<p>Ask "Suggest a name for a coffee shop in Hanoi." five times with <code>temperature=0</code>, then five times with <code>temperature=1.2</code>. How many different answers do you get each time? When would you want each setting (LLM Basics - 6)?</p>
<details class="lab">
  <summary>Hint</summary>
  <div class="demo"><p>Collect the answers in a Python <code>set</code>; its length is the number of different answers. Use a small <code>max_tokens</code>, such as 20, to keep it fast.</p></div>
</details>
<h4>Exercise 5: count the token tax</h4>
<p>Send the same short text in English and in Vietnamese (for example, a sentence and its translation), and read <code>resp.usage.prompt_tokens</code> for each. Which one uses more tokens, and by how much? If you paid per token, how much more would 1,000 Vietnamese requests cost (LLM Basics - 1)?</p>
<details class="lab">
  <summary>Hint</summary>
  <div class="demo"><p>Send each text as the only <code>user</code> message, with no system message, so the counts are easy to compare. The count also includes a few tokens for the chat template, so compare the difference, not only the ratio.</p></div>
</details>
<h4>Exercise 6: one script, two servers (optional)</h4>
<p>If you finished <a href="../setup-openai-api/">Setup - OpenAI API</a>, run your script from Exercise 1 against the OpenAI cloud too, by changing only <code>base_url</code>, the key and the model name. Compare the answers, the speed and the token counts of the local and the cloud model.</p>
<details class="lab">
  <summary>Hint</summary>
  <div class="demo"><p>Read <code>OPENAI_BASE_URL</code>, the key and the model name from a <code>.env</code> file, so you switch servers without touching the code. Time each call with <code>time.perf_counter()</code>.</p></div>
</details>
</section>
<section class="chapter" id="section-13">
<h2>Key takeaways</h2>
<ul>
  <li>Ollama is a free local server for open models; the openai SDK is a client that can call Ollama or the OpenAI cloud with the same code.</li>
  <li>Ollama runs open models locally and serves them on <code>http://localhost:11434</code>.</li>
  <li>Use the openai SDK with <code>base_url="http://localhost:11434/v1"</code>: the same code then works with OpenAI and with local models.</li>
  <li><code>ollama ps</code> is your dashboard: memory, CPU or GPU, context length.</li>
  <li>Every message has a <code>role</code> (system, user, assistant, tool) and a <code>content</code>; the model has no memory, so send the whole history each time.</li>
  <li>After work: <code>ollama stop</code> frees GPU memory, quitting the app stops the server, and <code>ollama rm</code> frees disk.</li>
  <li>The default context is often only 4,096 tokens, and longer prompts are cut silently. Raise it with <code>OLLAMA_CONTEXT_LENGTH</code>, <code>num_ctx</code> or a Modelfile.</li>
  <li>Keep the server on <code>127.0.0.1</code>; it has no password.</li>
</ul>
</section>
