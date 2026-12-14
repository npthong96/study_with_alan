---
title: "Context Window, KV Cache and the Cost of Long Context"
description: "What the context window is, how the KV cache makes generation fast, how much memory it needs, and why long context costs more."
date: 2026-12-11
topic: "LLM Basics"
num: 4
tags:
  - "LLM Basics"
readingTime: 30
intro: "Model pages often say \"128K context\". What does that mean, and why is a long prompt slower and more expensive? In this lesson you learn what the context window is, how the <strong>KV cache</strong> makes generation fast, and how to estimate its memory cost. At the end, you see every idea with real numbers from a model running on your own computer with Ollama."
objectives:
  - "Explain what the context window is and what counts toward it."
  - "Explain what the KV cache stores and why it speeds up generation."
  - "Calculate the KV cache memory for a model."
  - "List the costs of long context: money, memory, speed and quality."
  - "See each idea with Ollama: a cut prompt, prefill and decode times, KV cache memory and cache reuse."
quiz:
  - question: "What counts toward the context window?"
    options:
      - "Only the user's last message"
      - "Only the model's answer"
      - "Everything: system prompt, history, documents, tool results and the answer"
      - "Only the system prompt"
    answer: 2
    explanation: "The context window is the total number of tokens the model works with at once, including the output it writes."
  - question: "Why can the keys and values of earlier tokens be cached?"
    options:
      - "Because of the causal mask, they do not change when new tokens are added"
      - "Because the model has no attention"
      - "Because the cache is stored on disk"
      - "Because all tokens have the same keys"
    answer: 0
    explanation: "An earlier token never looks at later tokens, so its K and V stay the same. We compute them once and reuse them."
  - question: "A model has 32 layers, 8 KV heads, head size 128, and uses 16-bit numbers. How much KV cache does one token need?"
    options:
      - "32 KB"
      - "64 KB"
      - "128 KB"
      - "1 MB"
    answer: 2
    explanation: "2 × 32 × 8 × 128 × 2 bytes = 131,072 bytes = 128 KB (128 KiB) per token. These are the numbers of Llama 3.1 8B from section 4."
  - question: "What does GQA (Grouped-Query Attention) do?"
    options:
      - "It makes the context window longer for free"
      - "It lets several query heads share one K/V head, so the KV cache is smaller"
      - "It removes the causal mask"
      - "It compresses the prompt text"
    answer: 1
    explanation: "Fewer KV heads means fewer K and V vectors to store for each token."
  - question: "Which is a good way to reduce the cost of a long, repeated system prompt?"
    options:
      - "Send it twice"
      - "Use prompt caching, if the API offers it"
      - "Translate it into Vietnamese"
      - "Use a bigger model"
    answer: 1
    explanation: "Prompt caching reuses the work for a repeated prompt prefix, so it is cheaper and faster."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. The context window</h2>
<p>An LLM has <strong>no memory</strong> of its own. Each time you call it, it only sees the tokens you send in that call, plus the tokens it writes as its answer. The <strong>context window</strong> is the maximum number of tokens it can hold in one call: input and output together.</p>
<p>Think of it as a desk of a fixed size. The model can only read the papers that are on the desk right now. If a paper does not fit on the desk, the model has never seen it. And when the call ends, the desk is cleared.</p>
<figure class="figure">
  <svg id="cw" viewBox="0 0 640 190" role="img" aria-labelledby="cw-title">
    <title id="cw-title">A context window of 4,096 tokens drawn as one bar. From left to right it holds the system prompt, the chat history, documents, the new question and the answer. The rest is free. Everything left of the answer is the input; the answer is the output.</title>
    <style>
      #cw .sys { fill: rgba(120, 120, 120, 0.25); stroke: var(--muted); }
      #cw .his { fill: var(--accent-soft); stroke: var(--accent); }
      #cw .doc { fill: rgba(70, 110, 200, 0.18); stroke: #466ec8; }
      #cw .q { fill: rgba(198, 40, 40, 0.15); stroke: #c62828; }
      #cw .ans { fill: rgba(248, 117, 43, 0.22); stroke: var(--highlight); }
      #cw .free { fill: none; stroke: var(--muted); stroke-dasharray: 5 4; }
      #cw .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #cw .s { font: 11px sans-serif; fill: var(--muted); text-anchor: middle; }
      #cw .h { font: 700 13px sans-serif; fill: var(--text); text-anchor: middle; }
      #cw .line { stroke: var(--muted); fill: none; }
    </style>
    <text class="h" x="320" y="18">Context window: 4,096 tokens (num_ctx)</text>
    <path class="line" d="M20 30 V24 H620 V30" />
    <text class="s" x="40" y="50">System</text>
    <text class="s" x="395" y="50">Question</text>
    <rect class="sys" x="20" y="60" width="40" height="44" />
    <rect class="his" x="60" y="60" width="140" height="44" /><text class="t" x="130" y="86">Chat history</text>
    <rect class="doc" x="200" y="60" width="180" height="44" /><text class="t" x="290" y="86">Documents, tool results</text>
    <rect class="q" x="380" y="60" width="30" height="44" />
    <rect class="ans" x="410" y="60" width="90" height="44" /><text class="t" x="455" y="86">Answer</text>
    <rect class="free" x="500" y="60" width="120" height="44" /><text class="s" x="560" y="86">free</text>
    <path class="line" d="M20 114 V120 H408 V114" /><text class="t" x="214" y="138">Input: the prompt (usage.prompt_tokens)</text>
    <path class="line" d="M412 114 V120 H498 V114" /><text class="t" x="455" y="138">Output</text>
    <text class="s" x="455" y="154">(usage.completion_tokens)</text>
    <text class="s" x="320" y="180">Input + output must fit in the window. The model sees nothing outside it.</text>
  </svg>
  <figcaption>Figure 1. Everything the model works with in one call must fit in the context window.</figcaption>
</figure>
<p>In this section we see this with your local model. We use the <strong>OpenAI API</strong> (<code>pip install openai</code>), pointed at the Ollama server on your computer, so the same code also works with OpenAI's cloud models (see <a href="../setup-ollama/">Setup - Ollama</a> and <a href="../setup-openai-api/">Setup - OpenAI API</a>). Every answer has a <code>usage</code> part that tells you how many tokens went in (<code>prompt_tokens</code>) and how many came out (<code>completion_tokens</code>). The results below are from one run; yours may differ a little.</p>
<h3>Step 1: count the tokens of one call</h3>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # Ollama on your computer
MODEL = "qwen2.5:1.5b"
<span></span>
def ask(messages, model=MODEL, **options):
    """Send messages to the model. Returns the full response."""
    return client.chat.completions.create(model=model, messages=messages, temperature=0, **options)
<span></span>
r = ask([{"role": "user", "content": "Hi"}])
print("prompt tokens:", r.usage.prompt_tokens, "| answer tokens:", r.usage.completion_tokens)
print(r.choices[0].message.content)</code></pre>
<pre class="output" data-lang="text"><code>prompt tokens: 30 | answer tokens: 10
Hello! How can I help you today?</code></pre>
<p>We typed one word, “Hi”, which is 1 token. But the model read <strong>30 tokens</strong>. Where did the other 29 come from? The server wraps your message in the model's <strong>chat template</strong> (special tokens that mark who is speaking) and adds Qwen's default system prompt (“You are Qwen, created by Alibaba Cloud…”). They take space in the window too, even though you never see them. Then the answer used 10 more tokens, so this call used 30 + 10 = 40 tokens of the window.</p>
<h3>Step 2: the model does not remember earlier calls</h3>
<pre class="output" data-lang="python"><code>first = ask([{"role": "user", "content": "My name is Alan and I live in Da Nang."}])
<span></span>
# A new call with only the new question
r = ask([{"role": "user", "content": "What is my name and where do I live?"}])
print("Without history:", r.usage.prompt_tokens, "tokens -&gt;", r.choices[0].message.content[:70])
<span></span>
# The same question, with the earlier messages sent again
history = [
    {"role": "user", "content": "My name is Alan and I live in Da Nang."},
    {"role": "assistant", "content": first.choices[0].message.content},
    {"role": "user", "content": "What is my name and where do I live?"},
]
r = ask(history)
print("With history:   ", r.usage.prompt_tokens, "tokens -&gt;", r.choices[0].message.content)</code></pre>
<pre class="output" data-lang="text"><code>Without history: 39 tokens -&gt; I'm sorry, but I don't have any information about your name or where y
With history:    94 tokens -&gt; Your name is Alan and you live in Da Nang, Vietnam.</code></pre>
<p>In the second call, the model had no idea who Alan is: that information was not on its desk. In the third call we sent the earlier messages <strong>again</strong>, and now it “remembers”. This is how every chat app works, including ChatGPT: it sends the <strong>whole conversation</strong> again with every new message. The model only seems to remember because the history is inside the window.</p>
<h3>Step 3: a chat fills the window, turn by turn</h3>
<p>Because the whole history is sent each time, the prompt gets longer with every turn (<code>total_tokens</code> = prompt + answer):</p>
<pre class="output" data-lang="python"><code>messages = [{"role": "system", "content": "You are a helpful assistant. Answer in about 100 words."}]
for question in ["What is Hanoi famous for?", "And Da Nang?", "And Hue?",
                 "Which one is best in winter?", "Summarize our chat."]:
    messages.append({"role": "user", "content": question})
    r = ask(messages)
    messages.append({"role": "assistant", "content": r.choices[0].message.content})
    used = r.usage.total_tokens                      # prompt + answer
    print(f"turn {len(messages) // 2}: prompt {r.usage.prompt_tokens:4} + answer {r.usage.completion_tokens:3}"
          f" = {used:4} of 4096 ({used / 4096:.0%})")</code></pre>
<pre class="output" data-lang="text"><code>turn 1: prompt   35 + answer 211 =  246 of 4096 (6%)
turn 2: prompt  260 + answer 184 =  444 of 4096 (11%)
turn 3: prompt  456 + answer 206 =  662 of 4096 (16%)
turn 4: prompt  678 + answer 157 =  835 of 4096 (20%)
turn 5: prompt  850 + answer 117 =  967 of 4096 (24%)</code></pre>
<p>Five short turns already use about a quarter of a 4,096-token window. A long chat, a pasted document or a few tool results can fill it quickly. Agents (Part D) have the same problem: every tool call and result stays in the history.</p>
<h3>Step 4: the answer needs room too</h3>
<p>To see this, we need models with <strong>different window sizes</strong>. The window is a setting of the <em>server</em>, not of one request: the OpenAI API has no field for it, and Ollama ignores it if you try. So we make named copies of the model with a <strong>Modelfile</strong>, one per window size. Run this once in a terminal (we also use these copies in section 6):</p>
<pre class="output" data-lang="bash"><code>for n in 256 2048 4096 8192 16384 32768; do
  printf "FROM qwen2.5:1.5b\nPARAMETER num_ctx $n\n" &gt; Modelfile
  ollama create qwen-ctx$n -f Modelfile
done
ollama list</code></pre>
<pre class="output" data-lang="text"><code>NAME                    ID              SIZE      MODIFIED
qwen-ctx32768:latest    66eb39c3ce59    986 MB    About a minute ago
qwen-ctx16384:latest    a710b9add597    986 MB    About a minute ago
qwen-ctx8192:latest     687e23928e59    986 MB    About a minute ago
qwen-ctx4096:latest     0fb13e640188    986 MB    About a minute ago
qwen-ctx2048:latest     37692c51e85b    986 MB    About a minute ago
qwen-ctx256:latest      15b18539ac66    986 MB    About a minute ago
qwen2.5:1.5b            65ec06548149    986 MB    21 minutes ago</code></pre>
<p>The copies share the same weights file, so they take almost no extra disk space (the 986 MB is shown for each, but stored once). Now we ask for a long answer with a very small window (256 tokens) and with a normal one (4,096):</p>
<pre class="output" data-lang="python"><code>question = [{"role": "user", "content": "Count from 1 to 200, separated by commas."}]
for model in ["qwen-ctx256", "qwen-ctx4096"]:
    r = ask(question, model=model)
    print(f"{model}: prompt {r.usage.prompt_tokens} + answer {r.usage.completion_tokens} tokens,"
          f" finish_reason='{r.choices[0].finish_reason}', last numbers: {r.choices[0].message.content[-20:]}")</code></pre>
<pre class="output" data-lang="text"><code>qwen-ctx256: prompt 43 + answer 2560 tokens, finish_reason='length', last numbers: , 531, 532, 533, 534
qwen-ctx4096: prompt 43 + answer 891 tokens, finish_reason='stop', last numbers: , 197, 198, 199, 200</code></pre>
<p>With 4,096 tokens, the model counted to 200 and stopped (<code>finish_reason='stop'</code>). With 256 tokens, the window was full after about 210 answer tokens. Ollama then <strong>threw away the oldest tokens</strong> to make room, and the oldest tokens were our question, “Count from 1 to 200”. The model could no longer see where to stop, so it kept counting past 500, until Ollama stopped it after 2,560 tokens (<code>finish_reason='length'</code>). The model forgot the instruction because it fell out of the window.</p>
<h3>Step 5: two different numbers</h3>
<p>When people say “the context window”, they can mean two numbers:</p>
<pre class="output" data-lang="shellsession"><code>$ ollama show qwen2.5:1.5b | grep "context length"
    context length      32768
$ ollama ps
NAME            ID              SIZE      PROCESSOR    CONTEXT    RUNNER      UNTIL
qwen2.5:1.5b    65ec06548149    1.2 GB    100% GPU     4096       llamacpp    4 minutes from now</code></pre>
<ul>
  <li>The <strong>model's maximum</strong>: how long a context the model was trained for. Here 32,768 tokens (<code>ollama show</code>). Model pages say “32K context” or “128K context”.</li>
  <li>The <strong>window actually used</strong>: what the server reserves for this run. In Ollama this is <code>num_ctx</code>, often only 4,096 by default (the <code>CONTEXT</code> column of <code>ollama ps</code>). You can raise it up to the maximum with a Modelfile as in step 4, but a bigger window needs more memory (section 4 explains why). With OpenAI's cloud models, the window is fixed by the model, and you can see it on the model's page.</li>
</ul>
<p>Section 6 shows what happens when a prompt is longer than the window that is used: Ollama cuts it without an error, and the model makes up an answer.</p>
<h3>How big is a window?</h3>
<table>
  <thead><tr><th>Window</th><th>Rough size in English</th><th>Examples</th></tr></thead>
  <tbody>
    <tr><td>2,048 tokens</td><td>about 1,500 words, 3 pages</td><td>early GPT-3 (2020)</td></tr>
    <tr><td>4,096 tokens</td><td>about 3,000 words, 6 pages</td><td>Ollama's usual default</td></tr>
    <tr><td>32,768 tokens</td><td>about 25,000 words, a long report</td><td>Qwen2.5 small models</td></tr>
    <tr><td>128K tokens</td><td>about 100,000 words, a novel</td><td>common for today's large models</td></tr>
    <tr><td>1M tokens or more</td><td>several books</td><td>some cloud models</td></tr>
  </tbody>
</table>
<p>As a rule of thumb, 1,000 English tokens is about 750 words. Vietnamese often needs more tokens for the same text, depending on the tokenizer (LLM Basics - 1).</p>
<p class="note"><strong>When the text does not fit</strong>, something must give. A cloud API usually returns an error. Ollama cuts the prompt or drops the oldest tokens, <em>without an error</em> (step 4 above and section 6). Chat apps often drop or summarize the oldest messages. In every case, the model knows nothing about what is outside the window.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Two phases: prefill and decode</h2>
<p>Every answer from an LLM is made in two phases. Think of a student in an exam:</p>
<ol>
  <li><strong>Prefill = reading the question.</strong> The model reads your whole prompt. It already has every prompt token, so it can process them <strong>all at the same time</strong>, in parallel on the GPU. This is fast per token, but a longer prompt still takes longer.</li>
  <li><strong>Decode = writing the answer.</strong> The model writes the answer <strong>one token at a time</strong> (the optional LLM Basics - 2 shows why). It cannot write the second token before it has chosen the first one, because each new token depends on all the tokens before it. So these steps must happen one after another.</li>
</ol>
<p>The user feels the two phases as two different things:</p>
<ul>
  <li>Prefill decides the <strong>time to first token</strong> (TTFT): how long you wait before the answer starts to appear.</li>
  <li>Decode decides the <strong>tokens per second</strong>: how fast the answer appears after that.</li>
</ul>
<figure class="figure">
  <svg id="pd" viewBox="0 0 640 215" role="img" aria-labelledby="pd-title">
    <title id="pd-title">Timeline of two requests. Short prompt: a very short prefill, then answer tokens one by one. Long prompt: a long prefill before the first token, then answer tokens one by one at the same speed as before.</title>
    <style>
      #pd .pre { fill: var(--accent-soft); stroke: var(--accent); }
      #pd .dec { fill: rgba(248, 117, 43, 0.22); stroke: var(--highlight); }
      #pd .t { font: 12px sans-serif; fill: var(--text); }
      #pd .c { text-anchor: middle; }
      #pd .s { font: 11px sans-serif; fill: var(--muted); }
      #pd .b { font: 700 12px sans-serif; fill: var(--text); }
      #pd .line { stroke: var(--muted); fill: none; }
    </style>
    <text class="b" x="10" y="56">Short prompt</text><text class="s" x="10" y="72">33 tokens</text>
    <rect class="pre" x="120" y="44" width="12" height="26" rx="3" /><rect class="dec" x="136" y="44" width="14" height="26" rx="3" /><rect class="dec" x="154" y="44" width="14" height="26" rx="3" /><rect class="dec" x="172" y="44" width="14" height="26" rx="3" /><rect class="dec" x="190" y="44" width="14" height="26" rx="3" /><rect class="dec" x="208" y="44" width="14" height="26" rx="3" /><rect class="dec" x="226" y="44" width="14" height="26" rx="3" /><rect class="dec" x="244" y="44" width="14" height="26" rx="3" /><rect class="dec" x="262" y="44" width="14" height="26" rx="3" />
    <text class="s" x="290" y="62">answer: one token at a time</text>
    <text class="b" x="10" y="126">Long prompt</text><text class="s" x="10" y="142">9,521 tokens</text>
    <rect class="pre" x="120" y="114" width="300" height="26" rx="3" /><text class="t c" x="270" y="131">read all 9,521 tokens at once</text><rect class="dec" x="424" y="114" width="14" height="26" rx="3" /><rect class="dec" x="442" y="114" width="14" height="26" rx="3" /><rect class="dec" x="460" y="114" width="14" height="26" rx="3" /><rect class="dec" x="478" y="114" width="14" height="26" rx="3" /><rect class="dec" x="496" y="114" width="14" height="26" rx="3" /><rect class="dec" x="514" y="114" width="14" height="26" rx="3" /><rect class="dec" x="532" y="114" width="14" height="26" rx="3" /><rect class="dec" x="550" y="114" width="14" height="26" rx="3" />
    <path class="line" d="M120 150 V156 H420 V150" /><text class="t c" x="270" y="172">time to first token: 1.5 s</text>
    <path class="line" d="M424 150 V156 H564 V150" /><text class="t c" x="494" y="172">about 0.009 s per token</text>
    <text class="s" x="120" y="36">0.015 s</text>
    <rect class="pre" x="120" y="192" width="14" height="14" rx="2" /><text class="s" x="140" y="204">Prefill: read the prompt in one pass</text>
    <rect class="dec" x="360" y="192" width="14" height="14" rx="2" /><text class="s" x="380" y="204">Decode: write one token per step</text>
  </svg>
  <figcaption>Figure 2. A long prompt makes the wait before the first token longer. After that, the answer comes at the same speed.</figcaption>
</figure>
<h3>See the two phases with your local model</h3>
<p>We <strong>stream</strong> an answer and print the time when each token arrives. We do it twice: with a very short prompt and with a long one (about 9,500 tokens). This uses the <code>client</code> from section 1, step 1, and the <code>qwen-ctx16384</code> model copy from step 4, because the long prompt does not fit in the default 4,096-token window.</p>
<p class="note"><strong>Streaming in short.</strong> Normally the API waits until the whole answer is ready and sends it at once. With <code>stream=True</code>, it sends the answer in small pieces called <em>chunks</em>, as soon as each token is made. You read them in a <code>for</code> loop, and the new text of each chunk is in <code>chunk.choices[0].delta.content</code>. <code>stream_options={"include_usage": True}</code> adds the token counts to the last chunk. You first used this in <a href="../setup-openai-api/#section-5">Setup - OpenAI API, section 5</a>; LLM Basics - 6 explains it in more depth.</p>
<pre class="output" data-lang="python"><code>import random
import time
<span></span>
def watch(prompt, model="qwen-ctx16384", max_tokens=12, show=True):
    """Stream an answer and print when each token arrives."""
    start = last = time.perf_counter()
    stream = client.chat.completions.create(
        model=model, messages=[{"role": "user", "content": prompt}],
        temperature=0, max_tokens=max_tokens,
        stream=True, stream_options={"include_usage": True},
    )
    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content and show:
            now = time.perf_counter()
            print(f"{now - start:6.3f}s  (+{now - last:.3f}s)  {chunk.choices[0].delta.content!r}")
            last = now
        if chunk.usage and show:
            print(f"prompt: {chunk.usage.prompt_tokens} tokens, answer: {chunk.usage.completion_tokens} tokens")
<span></span>
watch("Hi", max_tokens=1, show=False)       # warm-up: load the model first
<span></span>
print("--- short prompt ---")
watch("Name three fruits.")
<span></span>
print("--- long prompt ---")
story = " ".join(f"Day {i}: Lan walked to school and saw a red bird." for i in range(1, 600))
# A random first line, so Ollama cannot reuse the cache of an earlier run
# (section 6, experiment 4) and we see the full reading time.
watch(f"Note {random.randint(0, 10**9)}.\n" + story + "\n\nName three fruits.")</code></pre>
<pre class="output" data-lang="text"><code>--- short prompt ---
 0.015s  (+0.015s)  'Three'
 0.024s  (+0.009s)  ' common'
 0.033s  (+0.009s)  ' fruits'
 0.041s  (+0.008s)  ' are'
 0.049s  (+0.008s)  ' apples'
 0.057s  (+0.008s)  ','
 0.066s  (+0.009s)  ' bananas'
 0.073s  (+0.008s)  ','
 0.082s  (+0.008s)  ' and'
 0.089s  (+0.007s)  ' oranges'
 0.096s  (+0.007s)  '.'
prompt: 33 tokens, answer: 12 tokens
--- long prompt ---
 1.525s  (+1.525s)  'Three'
 1.534s  (+0.010s)  ' fruits'
 1.544s  (+0.009s)  ' are'
 1.553s  (+0.009s)  ':'
 1.561s  (+0.009s)  ' apple'
 1.571s  (+0.009s)  ','
 1.580s  (+0.009s)  ' banana'
 1.589s  (+0.008s)  ','
 1.598s  (+0.009s)  ' and'
 1.606s  (+0.008s)  ' orange'
 1.615s  (+0.009s)  '.'
prompt: 9521 tokens, answer: 12 tokens</code></pre>
<p>Read the two columns: the first is the time since we sent the request; the second (+…) is the wait since the token before.</p>
<ul>
  <li><strong>The first token</strong> came after 0.015 s for the short prompt, but after <strong>1.525 s</strong> for the long one. That wait is the <strong>prefill</strong>: the model had to read 9,521 tokens first.</li>
  <li><strong>Every token after that</strong> came about <strong>0.009 s</strong> after the one before, for <em>both</em> prompts. That is the <strong>decode</strong> speed: about 115 tokens per second.</li>
</ul>
<h3>Why is prefill so much faster per token?</h3>
<p>Do the math with the numbers above:</p>
<table>
  <thead><tr><th></th><th>Prefill (reading)</th><th>Decode (writing)</th></tr></thead>
  <tbody>
    <tr><td>Work</td><td>9,521 tokens in 1.525 s</td><td>1 token in about 0.009 s</td></tr>
    <tr><td>Speed</td><td>about <strong>6,200 tokens/s</strong></td><td>about <strong>115 tokens/s</strong></td></tr>
    <tr><td>How</td><td>all tokens together, in parallel</td><td>one token per step, in order</td></tr>
    <tr><td>Decides</td><td>time to first token</td><td>tokens per second</td></tr>
    <tr><td>Grows with</td><td>prompt length</td><td>answer length</td></tr>
  </tbody>
</table>
<p>Reading is about <strong>50 times faster</strong> per token than writing. The reason is memory, not math. To make one decode step, the GPU must read <em>all</em> the model's weights (1.5 billion numbers here) from its memory, and it gets only <strong>one</strong> token for that work. In prefill, it reads the weights once and uses them for <strong>all 9,521 tokens</strong> together. In CV terms: prefill is like running a CNN on a whole batch of images in one pass; decode is like a loop that must run the network again for every single step.</p>
<h3>A simple formula for waiting time</h3>
<p class="note" style="text-align:center"><code>total time ≈ time to first token + answer tokens ÷ decode speed</code></p>
<p>For example, with the long prompt and a 500-token answer: 1.5 s + 500 ÷ 115 ≈ 1.5 + 4.3 = <strong>about 6 s</strong>. So:</p>
<ul>
  <li>A <strong>long prompt with a short answer</strong> (for example, “classify this document”) is mostly prefill: a short wait, then done.</li>
  <li>A <strong>short prompt with a long answer</strong> (for example, “write an essay”) is mostly decode: it starts at once but takes a long time to finish. Streaming helps here, because the user can start reading early.</li>
</ul>
<p>Decode has one more problem: every new token must look at the keys and values of <em>all</em> tokens before it. Computing them again at every step would be very slow. The next section shows how the model avoids that: the <strong>KV cache</strong>.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. The KV cache</h2>
<p>Section 2 showed that decode writes one token at a time. This section explains the trick that makes each of those steps fast: the <strong>KV cache</strong>.</p>
<h3>Step 1: what attention needs from earlier tokens</h3>
<p>Inside every layer, attention lets a token look at the tokens before it (LLM Basics - 2). For this, every token makes three vectors:</p>
<table>
  <thead><tr><th>Vector</th><th>Meaning</th><th>A meeting as an example</th></tr></thead>
  <tbody>
    <tr><td><strong>Q</strong> (query)</td><td>what this token is looking for</td><td>the question you ask the room</td></tr>
    <tr><td><strong>K</strong> (key)</td><td>what this token is about</td><td>each person's name tag: what they know about</td></tr>
    <tr><td><strong>V</strong> (value)</td><td>what this token can tell others</td><td>what each person says if you ask them</td></tr>
  </tbody>
</table>
<p>To choose the next token, the <strong>newest</strong> token compares its Q with the K of <strong>every earlier token</strong>, gets a score for each, and takes a weighted mix of their V. So at every step the model needs:</p>
<ul>
  <li>one <strong>Q</strong>: only from the newest token;</li>
  <li><strong>K and V of all tokens so far</strong>: the prompt and every answer token already written.</li>
</ul>
<h3>Step 2: old K and V never change</h3>
<p>Because of the <strong>causal mask</strong>, a token can only look at tokens <em>before</em> it, never after it. So when a new token is added at the end, nothing changes for the earlier tokens: they see exactly what they saw before, so their K and V (in every layer) stay exactly the same. It is like writing on paper: the words you already wrote do not change when you write the next word.</p>
<p>So there is no reason to compute them again. The model computes the K and V of each token <strong>once</strong>, keeps them in GPU memory, and reuses them at every later step. This stored memory is the <strong>KV cache</strong>.</p>
<h3>Step 3: follow one example</h3>
<p>The prompt is “The cat sat on” and the model writes “the mat .”:</p>
<table>
  <thead><tr><th>Step</th><th>New token</th><th>Without a cache: compute K, V for</th><th>With a cache: compute K, V for</th><th>With a cache: read from the cache</th></tr></thead>
  <tbody>
    <tr><td>prefill</td><td>The, cat, sat, on</td><td>4 tokens</td><td>4 tokens (and save them)</td><td>–</td></tr>
    <tr><td>decode 1</td><td>the</td><td>5 tokens (all again)</td><td>1 token</td><td>4</td></tr>
    <tr><td>decode 2</td><td>mat</td><td>6 tokens (all again)</td><td>1 token</td><td>5</td></tr>
    <tr><td>decode 3</td><td>.</td><td>7 tokens (all again)</td><td>1 token</td><td>6</td></tr>
  </tbody>
</table>
<figure class="figure">
  <svg id="kv" viewBox="0 0 640 210" role="img" aria-labelledby="kv-title">
    <title id="kv-title">Without a cache, every step recomputes keys and values for all tokens. With a cache, each step computes only the new token and reuses the stored ones.</title>
    <style>
      #kv .old { fill: var(--accent-soft); stroke: var(--accent); }
      #kv .re { fill: rgba(198, 40, 40, 0.15); stroke: #c62828; }
      #kv .new { fill: rgba(248, 117, 43, 0.18); stroke: var(--highlight); }
      #kv .h { font: 700 14px sans-serif; fill: var(--text); }
      #kv .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #kv .l { font: 12px sans-serif; fill: var(--muted); }
    </style>
    <text class="h" x="10" y="22">Without cache (decode 1)</text>
    <rect class="re" x="10" y="34" width="56" height="30" rx="4" /><text class="t" x="38" y="54">The</text>
    <rect class="re" x="70" y="34" width="56" height="30" rx="4" /><text class="t" x="98" y="54">cat</text>
    <rect class="re" x="130" y="34" width="56" height="30" rx="4" /><text class="t" x="158" y="54">sat</text>
    <rect class="re" x="190" y="34" width="56" height="30" rx="4" /><text class="t" x="218" y="54">on</text>
    <rect class="new" x="250" y="34" width="56" height="30" rx="4" /><text class="t" x="278" y="54">the</text>
    <text class="l" x="320" y="54">K, V computed again for all 5 tokens</text>
    <text class="h" x="10" y="112">With KV cache (decode 1)</text>
    <rect class="old" x="10" y="124" width="56" height="30" rx="4" /><text class="t" x="38" y="144">The</text>
    <rect class="old" x="70" y="124" width="56" height="30" rx="4" /><text class="t" x="98" y="144">cat</text>
    <rect class="old" x="130" y="124" width="56" height="30" rx="4" /><text class="t" x="158" y="144">sat</text>
    <rect class="old" x="190" y="124" width="56" height="30" rx="4" /><text class="t" x="218" y="144">on</text>
    <rect class="new" x="250" y="124" width="56" height="30" rx="4" /><text class="t" x="278" y="144">the</text>
    <text class="l" x="320" y="144">reuse 4 stored K, V + compute 1 new</text>
    <rect class="re" x="10" y="182" width="14" height="14" rx="2" /><text class="l" x="30" y="194">recomputed</text>
    <rect class="old" x="120" y="182" width="14" height="14" rx="2" /><text class="l" x="140" y="194">read from cache</text>
    <rect class="new" x="260" y="182" width="14" height="14" rx="2" /><text class="l" x="280" y="194">new token</text>
  </svg>
  <figcaption>Figure 3. The KV cache saves the keys and values of earlier tokens.</figcaption>
</figure>
<p>Without a cache, the work of each step grows with the length of the text: step <em>n</em> processes all <em>n</em> tokens again. Writing 1,000 tokens then processes about 1 + 2 + … + 1,000 ≈ <strong>500,000</strong> token positions. With a cache, each step processes only the one new token: about <strong>1,000</strong> in total.</p>
<h3>Step 4: see it with your local model</h3>
<p>We cannot switch the cache off in Ollama, but we can see what it does. If the cache works, every new token costs about the same time, even late in a long answer, because each step only adds one token. We ask for a long story (2,000 tokens) and measure the time per token in blocks of 100. This uses the <code>client</code> from section 1, step 1, and the <code>qwen-ctx4096</code> model copy from step 4.</p>
<pre class="output" data-lang="python"><code>import time
<span></span>
def token_times(prompt, model="qwen-ctx4096", max_tokens=2000):
    """Stream a long answer and return the arrival time of every token."""
    times = []
    stream = client.chat.completions.create(
        model=model, messages=[{"role": "user", "content": prompt}],
        temperature=0, max_tokens=max_tokens, stream=True,
    )
    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            times.append(time.perf_counter())
    return times
<span></span>
times = token_times("Write a long story (at least 1,500 words) about a cat who travels from Hanoi to Saigon.")
print(f"{len(times)} tokens in {times[-1] - times[0]:.1f} s")
for first in [1, 501, 1001, 1501, 1901]:
    ms = (times[first + 98] - times[first - 1]) / 99 * 1000      # average gap in this block of 100
    print(f"tokens {first:4}-{first + 99:4}: {ms:.1f} ms per token")</code></pre>
<pre class="output" data-lang="text"><code>2000 tokens in 14.3 s
tokens    1- 100: 7.2 ms per token
tokens  501- 600: 7.0 ms per token
tokens 1001-1100: 7.1 ms per token
tokens 1501-1600: 7.2 ms per token
tokens 1901-2000: 7.3 ms per token</code></pre>
<p>The time per token stays at about <strong>7 ms</strong> from the first token to the 2,000th. Token 1,950 has to look at almost 2,000 earlier tokens, but their K and V are already in the cache, so it only computes its own.</p>
<p>How slow would it be <em>without</em> a cache? Each step would have to read the prompt and all earlier answer tokens again, like a new prefill. Let us estimate it with the prefill speed we measured in section 2:</p>
<pre class="output" data-lang="python"><code>prefill_speed = 6200      # tokens per second, measured in section 2
prompt_tokens = 40        # our short prompt, with the chat template
<span></span>
def without_cache(n):
    """Step n must read the prompt and all n-1 earlier answer tokens again."""
    return (prompt_tokens + n) / prefill_speed
<span></span>
for n in [1, 500, 1000, 2000]:
    print(f"token {n:4}: about {without_cache(n) * 1000:4.0f} ms per token without a cache")
total = sum(without_cache(n) for n in range(1, 2001))
print(f"2,000 tokens without a cache: about {total:.0f} s")</code></pre>
<pre class="output" data-lang="text"><code>token    1: about    7 ms per token without a cache
token  500: about   87 ms per token without a cache
token 1000: about  168 ms per token without a cache
token 2000: about  329 ms per token without a cache
2,000 tokens without a cache: about 336 s</code></pre>
<p>Without a cache, token 2,000 alone would take about a third of a second, and the whole story about <strong>336 s instead of 14 s</strong>: more than 20 times slower, and it gets worse the longer the answer is. With a cache, the time per token stays flat. This is why every LLM server uses a KV cache.</p>
<h3>The price: memory</h3>
<p>The cache is a trade: we save a lot of compute, but we must keep K and V of every token, in every layer, in GPU memory, for as long as the request runs. A longer context means a bigger cache. How big? That is the next section. (Section 6, experiment 4 also shows that Ollama keeps the cache <em>between</em> requests and reuses it when a new prompt starts the same way.)</p>
</section>
<section class="chapter" id="section-4" data-level="nice">
<h2>4. How big is the KV cache?</h2>
<p>Section 3 ended with a price: the cache must be kept in GPU memory. In this section we count <strong>how many numbers</strong> the cache holds, step by step, first for your local model <code>qwen2.5:1.5b</code>, then for a bigger model.</p>
<h3>Step 1: what is stored for one token</h3>
<p>Think of the cache as a <strong>filing cabinet</strong>. Every token gets its own folder. Inside the folder there is one page for each <strong>layer</strong>, and on each page the token writes its K and its V. Each layer has a few <strong>KV heads</strong> (attention looks at the text in a few ways at once), and each head has its own small K and V, each a list of <code>head_dim</code> numbers.</p>
<figure class="figure">
  <svg id="kvsize" viewBox="0 0 640 230" role="img" aria-labelledby="kvsize-title">
    <title id="kvsize-title">What the cache keeps for one token of qwen2.5:1.5b: in each of 28 layers, a key and a value for each of 2 KV heads, each 128 numbers long.</title>
    <style>
      #kvsize .k { fill: var(--accent-soft); stroke: var(--accent); }
      #kvsize .v { fill: rgba(248, 117, 43, 0.18); stroke: var(--highlight); }
      #kvsize .tok { fill: none; stroke: var(--text); }
      #kvsize .h { font: 700 13px sans-serif; fill: var(--text); text-anchor: middle; }
      #kvsize .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #kvsize .l { font: 12px sans-serif; fill: var(--muted); }
      #kvsize .line { stroke: var(--muted); fill: none; }
    </style>
    <rect class="tok" x="10" y="80" width="64" height="32" rx="4" /><text class="t" x="42" y="101">“cat”</text>
    <path class="line" d="M74 96 H96 M96 40 V170 M96 40 H104 M96 78 H104 M96 165 H104" />
    <text class="h" x="274" y="20">K (key)</text>
    <text class="h" x="499" y="20">V (value)</text>
    <text class="l" x="108" y="45">layer 1</text>
    <rect class="k" x="170" y="28" width="102" height="26" rx="4" /><text class="t" x="221" y="45">head 1: 128</text>
    <rect class="k" x="276" y="28" width="102" height="26" rx="4" /><text class="t" x="327" y="45">head 2: 128</text>
    <rect class="v" x="396" y="28" width="102" height="26" rx="4" /><text class="t" x="447" y="45">head 1: 128</text>
    <rect class="v" x="502" y="28" width="102" height="26" rx="4" /><text class="t" x="553" y="45">head 2: 128</text>
    <text class="l" x="108" y="83">layer 2</text>
    <rect class="k" x="170" y="66" width="102" height="26" rx="4" /><text class="t" x="221" y="83">head 1: 128</text>
    <rect class="k" x="276" y="66" width="102" height="26" rx="4" /><text class="t" x="327" y="83">head 2: 128</text>
    <rect class="v" x="396" y="66" width="102" height="26" rx="4" /><text class="t" x="447" y="83">head 1: 128</text>
    <rect class="v" x="502" y="66" width="102" height="26" rx="4" /><text class="t" x="553" y="83">head 2: 128</text>
    <text class="t" x="387" y="128">⋮  (layers 3 to 27, the same)  ⋮</text>
    <text class="l" x="108" y="170">layer 28</text>
    <rect class="k" x="170" y="153" width="102" height="26" rx="4" /><text class="t" x="221" y="170">head 1: 128</text>
    <rect class="k" x="276" y="153" width="102" height="26" rx="4" /><text class="t" x="327" y="170">head 2: 128</text>
    <rect class="v" x="396" y="153" width="102" height="26" rx="4" /><text class="t" x="447" y="170">head 1: 128</text>
    <rect class="v" x="502" y="153" width="102" height="26" rx="4" /><text class="t" x="553" y="170">head 2: 128</text>
    <text class="l" x="10" y="214">One token = 2 (K, V) × 28 layers × 2 heads × 128 numbers = 14,336 numbers × 2 bytes = 28 KiB</text>
  </svg>
  <figcaption>Figure 4. What the KV cache keeps for one token of qwen2.5:1.5b. Every box is a list of 128 numbers.</figcaption>
</figure>
<h3>Step 2: count it for one token</h3>
<p>You can read these numbers for any model with <code>ollama show --verbose</code> (section 6, experiment 3 does it). For <code>qwen2.5:1.5b</code>, multiply them one by one:</p>
<table>
  <thead><tr><th>Multiply by</th><th>Why</th><th>Running total</th></tr></thead>
  <tbody>
    <tr><td>2</td><td>one K and one V</td><td>2</td></tr>
    <tr><td>28 layers</td><td>every layer keeps its own K and V</td><td>56</td></tr>
    <tr><td>2 KV heads</td><td>every KV head keeps its own K and V</td><td>112</td></tr>
    <tr><td>128 (head_dim)</td><td>numbers in each K or V</td><td>14,336 numbers</td></tr>
    <tr><td>2 bytes</td><td>each number is 16-bit</td><td><strong>28,672 bytes = 28 KiB</strong></td></tr>
  </tbody>
</table>
<p>28 KiB per token sounds small. But the cache keeps this for <strong>every token</strong> in the window, and for <strong>every user</strong> the server is answering at the same time. So the full formula is:</p>
<p class="note" style="text-align:center"><code>KV bytes = 2 × layers × kv_heads × head_dim × bytes_per_number × tokens × users</code></p>
<h3>Step 3: multiply by tokens and users</h3>
<p>Let us put the formula into a small Python function and try a few sizes. This needs no model and no server: it is just arithmetic. Llama 3.1 8B (32 layers, 8 KV heads, head size 128) is a common bigger model, so we compare it with yours.</p>
<pre class="output" data-lang="python"><code>def kv_cache_bytes(layers, kv_heads, head_dim, tokens, bytes_per_number=2, users=1):
    """Size of the KV cache: K and V, in every layer, for every KV head."""
    return 2 * layers * kv_heads * head_dim * bytes_per_number * tokens * users
<span></span>
qwen = dict(layers=28, kv_heads=2, head_dim=128)     # qwen2.5:1.5b (your local model)
llama = dict(layers=32, kv_heads=8, head_dim=128)    # Llama 3.1 8B
GiB = 2**30
<span></span>
print("One token:")
print(f"  qwen2.5:1.5b  {kv_cache_bytes(**qwen, tokens=1) / 1024:3.0f} KiB")
print(f"  Llama 3.1 8B  {kv_cache_bytes(**llama, tokens=1) / 1024:3.0f} KiB")
<span></span>
print("A full window, one user:")
for tokens in [4096, 32768]:
    q = kv_cache_bytes(**qwen, tokens=tokens) / GiB
    l = kv_cache_bytes(**llama, tokens=tokens) / GiB
    print(f"  {tokens:6} tokens: qwen2.5:1.5b {q:4.2f} GiB | Llama 3.1 8B {l:4.1f} GiB")
print(f"  131072 tokens: Llama 3.1 8B {kv_cache_bytes(**llama, tokens=131072) / GiB:.1f} GiB")
<span></span>
print("Llama 3.1 8B, 32768 tokens, 10 users at once:",
      f"{kv_cache_bytes(**llama, tokens=32768, users=10) / GiB:.1f} GiB")</code></pre>
<pre class="output" data-lang="text"><code>One token:
  qwen2.5:1.5b   28 KiB
  Llama 3.1 8B  128 KiB
A full window, one user:
    4096 tokens: qwen2.5:1.5b 0.11 GiB | Llama 3.1 8B  0.5 GiB
   32768 tokens: qwen2.5:1.5b 0.88 GiB | Llama 3.1 8B  4.0 GiB
  131072 tokens: Llama 3.1 8B 16.0 GiB
Llama 3.1 8B, 32768 tokens, 10 users at once: 40.0 GiB</code></pre>
<p>What the numbers say:</p>
<ul>
  <li>The cache grows in a <strong>straight line</strong> with the tokens: 8 times more tokens, 8 times more memory.</li>
  <li>For your model, a full 32K window needs about <strong>0.9 GiB</strong> of cache. The weights of <code>qwen2.5:1.5b</code> (4-bit) are only about 1 GB, so the cache can be as big as the model. Section 6, experiment 3 measures this with <code>ollama ps</code>.</li>
  <li>Llama 3.1 8B with its full 128K window needs <strong>16 GiB</strong> of cache: about as much as its 16-bit weights (16 GB), for <strong>one</strong> user.</li>
  <li>A server with 10 users at 32K tokens each needs <strong>40 GiB</strong> just for the cache. This is why serving long context is expensive, and why servers limit the window and the number of users at once.</li>
</ul>
<h3>Step 4: ways to make the cache smaller</h3>
<p>Look at the formula again: to make the cache smaller, you can make one of the numbers smaller. The two most common tricks change <code>kv_heads</code> and <code>bytes_per_number</code>. Using the same function:</p>
<pre class="output" data-lang="python"><code>normal = kv_cache_bytes(28, 2, 128, tokens=1)                       # qwen2.5:1.5b
no_gqa = kv_cache_bytes(28, 12, 128, tokens=1)                      # one KV head per query head
int8 = kv_cache_bytes(28, 2, 128, tokens=1, bytes_per_number=1)     # 8-bit cache
print(f"qwen2.5:1.5b as it is (GQA, 16-bit): {normal / 1024:4.0f} KiB per token")
print(f"without GQA (12 KV heads):           {no_gqa / 1024:4.0f} KiB per token")
print(f"with an 8-bit cache:                 {int8 / 1024:4.0f} KiB per token")</code></pre>
<pre class="output" data-lang="text"><code>qwen2.5:1.5b as it is (GQA, 16-bit):   28 KiB per token
without GQA (12 KV heads):            168 KiB per token
with an 8-bit cache:                   14 KiB per token</code></pre>
<table>
  <thead><tr><th>Trick</th><th>What it changes</th><th>Idea</th></tr></thead>
  <tbody>
    <tr><td><strong>GQA</strong> (Grouped-Query Attention)</td><td><code>kv_heads</code></td><td>Several query heads <strong>share</strong> one K/V head, like several students sharing one textbook. <code>qwen2.5:1.5b</code> has 12 query heads but only 2 KV heads, so its cache is 6 times smaller (28 instead of 168 KiB per token). Llama 3.1 8B: 32 query heads, 8 KV heads, 4 times smaller. This is built into the model; you cannot switch it on yourself.</td></tr>
    <tr><td><strong>Quantized KV cache</strong></td><td><code>bytes_per_number</code></td><td>Store K and V as 8-bit numbers instead of 16-bit: half the memory, with a very small loss in quality. In Ollama it is a server setting (the <code>OLLAMA_KV_CACHE_TYPE</code> environment variable), not something the OpenAI API can change.</td></tr>
    <tr><td><strong>PagedAttention</strong> (used in vLLM)</td><td>wasted memory</td><td>Does not change the formula. It stores the cache in small blocks, like pages in an operating system, so memory is only used for tokens that really exist, not reserved for a whole window. You will meet vLLM in Lesson 3.</td></tr>
  </tbody>
</table>
<p class="note">Remember from section 6, experiment 3: Ollama <strong>reserves</strong> the cache for the whole window when it loads the model. So with Ollama, the <code>tokens</code> in the formula is your <strong>window size</strong>, not the length of your prompt. Choose a window that is as big as you need, but not bigger.</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. The cost of long context</h2>
<table>
  <thead><tr><th>Cost</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td>Money</td><td>APIs charge for every input token, in every request. A 50K-token document sent 100 times is 5 million input tokens.</td></tr>
    <tr><td>Memory</td><td>The KV cache grows linearly with the number of tokens.</td></tr>
    <tr><td>Speed</td><td>Prefill attention grows roughly with the <em>square</em> of the prompt length, so the first token comes later. Each decode step also reads the whole cache.</td></tr>
    <tr><td>Quality</td><td>Models often use information at the start and end of a long prompt better than information in the middle ("lost in the middle").</td></tr>
  </tbody>
</table>
<p>Two practical tips: (1) many APIs offer <strong>prompt caching</strong>, which makes a repeated prompt prefix (like a long system prompt) much cheaper and faster; (2) do not paste everything into the prompt. Choosing only the useful parts is exactly what <strong>RAG</strong> does (Part C).</p>
<p>In CV terms: the KV cache is like caching backbone features for earlier video frames so you do not run the backbone again on every frame.</p>
</section>
<section class="chapter" id="section-6" data-level="nice">
<h2>6. See it yourself with Ollama</h2>
<p>The ideas in sections 2–5 are easier to believe when you see the numbers. In this section you run four small experiments on your own computer. Each one shows one idea: the context window, prefill and decode, the size of the KV cache, and reusing the cache.</p>
<p><strong>You need:</strong> the <code>client</code> and <code>ask()</code> from section 1, step 1, and the <code>qwen-ctx…</code> model copies from step 4 (each one is <code>qwen2.5:1.5b</code> with a different window size). All results below come from one run on a laptop with an RTX 4050 (6 GB). Your numbers will be different, but the patterns should be the same.</p>
<h3>Experiment 1: the model only sees what fits in the window</h3>
<p>We build a long, boring text: the <strong>first line</strong> holds a secret code, and then come hundreds of lines about doors. Then we ask for the code, once with a 4,096-token window and once with a 16,384-token window.</p>
<pre class="output" data-lang="python"><code>COLORS = ["red", "blue", "green", "white", "black", "yellow"]
<span></span>
def long_text(n_lines: int) -&gt; str:
    """A boring text, one fact per line. The secret is in the FIRST line."""
    lines = ["The secret code is 4817."]
    lines += [f"Room {i} has a {COLORS[i % 6]} door." for i in range(1, n_lines)]
    return "\n".join(lines)
<span></span>
question = "\n\nWhat is the secret code? Answer with the number only."
for model in ["qwen-ctx4096", "qwen-ctx16384"]:
    r = ask([{"role": "user", "content": long_text(800) + question}], model=model)
    print(f"{model:14} tokens the model saw={r.usage.prompt_tokens:5}  answer={r.choices[0].message.content!r}")</code></pre>
<pre class="output" data-lang="text"><code>qwen-ctx4096   tokens the model saw= 2050  answer='597'
qwen-ctx16384  tokens the model saw= 7933  answer='4817'</code></pre>
<p>What happened:</p>
<ul>
  <li>The prompt is about <strong>7,900 tokens</strong>. With a 4,096-token window, Ollama kept only the <strong>last 2,050 tokens</strong> (about half the window, so there is room left for the answer). The first line, with the secret, was thrown away.</li>
  <li>There was <strong>no error</strong>. The model simply never saw the secret, so it <strong>made one up</strong>: “597”. This is a hallucination caused by the context window (LLM Basics - 7).</li>
  <li>With a 16,384-token window, everything fits and the answer is right.</li>
</ul>
<p class="note"><code>usage.prompt_tokens</code> is the number of prompt tokens the model actually read. If it is much smaller than you expect, your prompt was cut. A cloud API such as OpenAI's does not cut silently: it returns an error when the prompt is too long.</p>
<h3>Experiment 2: prefill and decode</h3>
<p>We stream the answer (see "Streaming in short" in section 2) and measure two things: the <strong>time to the first token</strong>, which is mostly the <strong>prefill</strong> (reading the prompt), and the <strong>decode speed</strong> after that (writing the answer). We make the prompt longer and longer and ask for 50 output tokens each time:</p>
<pre class="output" data-lang="python"><code>import time
<span></span>
def timed(prompt, model, max_tokens=50):
    """Stream one answer. Measure time to first token and decode speed."""
    start, first, usage = time.perf_counter(), None, None
    stream = client.chat.completions.create(
        model=model, messages=[{"role": "user", "content": prompt}],
        temperature=0, max_tokens=max_tokens,
        stream=True, stream_options={"include_usage": True},   # usage comes in the last chunk
    )
    text = ""
    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            first = first or time.perf_counter()               # first token arrived
            text += chunk.choices[0].delta.content
        if chunk.usage:
            usage = chunk.usage
    end = time.perf_counter()
    return {"ttft": first - start, "decode_speed": (usage.completion_tokens - 1) / (end - first),
            "usage": usage, "text": text}
<span></span>
timed("Hi", "qwen-ctx32768", max_tokens=5)        # warm-up: load the model first
for n_lines in [10, 100, 400, 800, 1600]:
    # A different first line each time, so Ollama cannot reuse the cache of
    # the last call (see experiment 4) and we measure the full prefill.
    prompt = f"Test {n_lines}.\n" + long_text(n_lines) + "\n\nList the colors you saw."
    r = timed(prompt, "qwen-ctx32768")
    print(f"prompt {r['usage'].prompt_tokens:6} tokens | first token after {r['ttft']:6.3f}s"
          f" | decode {r['decode_speed']:5.1f} tokens/s")</code></pre>
<pre class="output" data-lang="text"><code>prompt    122 tokens | first token after  0.022s | decode 141.8 tokens/s
prompt    933 tokens | first token after  0.125s | decode 138.0 tokens/s
prompt   3933 tokens | first token after  0.551s | decode 128.5 tokens/s
prompt   7933 tokens | first token after  1.259s | decode 114.0 tokens/s
prompt  16534 tokens | first token after  3.348s | decode  99.1 tokens/s</code></pre>
<p>What it shows:</p>
<ul>
  <li>The <strong>prefill</strong> time grows with the prompt: 135 times more tokens took about 150 times longer (0.022 s → 3.35 s). This is the wait before the first token appears. It grows a bit <em>faster</em> than the prompt, because attention compares every token with all earlier tokens.</li>
  <li><strong>Decode</strong> gets slower too, from 142 to 99 tokens per second. Each new token must read the whole KV cache, and the cache is bigger when the prompt is longer.</li>
  <li>Prefill is fast per token (thousands of tokens per second, in parallel); decode is slow per token (one at a time). That is why a long prompt with a short answer is usually fine, but a long answer always takes time.</li>
</ul>
<h3>Experiment 3: how big is the KV cache?</h3>
<p>First, read the numbers for the formula from Ollama:</p>
<pre class="output" data-lang="shellsession"><code>$ ollama show --verbose qwen2.5:1.5b | grep -E "block_count|head_count|embedding_length"
    qwen2.attention.head_count                12
    qwen2.attention.head_count_kv             2
    qwen2.block_count                         28
    qwen2.embedding_length                    1536</code></pre>
<p>So the model has 28 layers, 2 KV heads (GQA: 12 query heads share 2 KV heads), and a head size of 1536 ÷ 12 = 128. Put them in the formula from section 4:</p>
<pre class="output" data-lang="python"><code>layers, kv_heads, head_dim, bytes_per_number = 28, 2, 1536 // 12, 2   # 16-bit cache
per_token = 2 * layers * kv_heads * head_dim * bytes_per_number
print(per_token / 1024, "KiB per token")                               # 28.0 KiB
for n in [2048, 8192, 32768]:
    print(f"{n:6} tokens -&gt; {n * per_token / 2**20:5.0f} MiB of KV cache")</code></pre>
<pre class="output" data-lang="text"><code>28.0 KiB per token
  2048 tokens -&gt;    56 MiB of KV cache
  8192 tokens -&gt;   224 MiB of KV cache
 32768 tokens -&gt;   896 MiB of KV cache</code></pre>
<p>Now measure. The OpenAI API cannot tell us about memory, so we read the <code>SIZE</code> column of <code>ollama ps</code> (a terminal command, called from Python here). Ollama <strong>reserves the cache for the whole window</strong> when it loads the model, so the memory depends on the window size, not on the length of your prompt:</p>
<pre class="output" data-lang="python"><code>import subprocess
<span></span>
for n in [2048, 8192, 32768]:
    model = f"qwen-ctx{n}"
    ask([{"role": "user", "content": "Hi"}], model=model, max_tokens=1)   # load it
    ps = subprocess.run(["ollama", "ps"], capture_output=True, text=True).stdout
    print(next(line for line in ps.splitlines() if line.startswith(model)))</code></pre>
<pre class="output" data-lang="text"><code>qwen-ctx2048:latest    37692c51e85b    1.1 GB    100% GPU     2048       llamacpp    4 minutes from now
qwen-ctx8192:latest    687e23928e59    1.4 GB    100% GPU     8192       llamacpp    4 minutes from now
qwen-ctx32768:latest   66eb39c3ce59    2.1 GB    100% GPU     32768      llamacpp    4 minutes from now</code></pre>
<p>The same model takes 1.1 GB with a 2K window and 2.1 GB with a 32K window: about <strong>1 GB more</strong>. The formula says the KV cache grows by 896 − 56 = 840 MiB (about 0.9 GB); the small rest is extra working memory Ollama reserves for computing attention over long prompts. The message: <strong>the window you choose costs memory before you send a single token</strong>. On a 6 GB GPU, a 7B model with a big window may no longer fit, and part of it runs on the CPU (check the <code>PROCESSOR</code> column).</p>
<h3>Experiment 4: reusing the cache</h3>
<p>Ollama keeps the KV cache of the last request. If the next prompt <strong>starts with the same tokens</strong>, it reuses their K and V and only computes the new part. The answer tells you how many prompt tokens came from the cache in <code>usage.prompt_tokens_details.cached_tokens</code>. We send the same long text three times, with a different question at the end:</p>
<pre class="output" data-lang="python"><code>text = long_text(800)
timed("Hi", "qwen-ctx16384", max_tokens=1)        # warm-up: load the model first
for q in ["What is the secret code?", "What color is the door of room 7?", "What is the secret code?"]:
    r = timed(text + "\n\n" + q, "qwen-ctx16384", max_tokens=20)
    cached = r["usage"].prompt_tokens_details.cached_tokens
    print(f"prompt {r['usage'].prompt_tokens} | from cache {cached} | first token after {r['ttft']:.3f}s | {r['text']!r}")</code></pre>
<pre class="output" data-lang="text"><code>prompt 7927 | from cache 24 | first token after 1.206s | 'The secret code is 4817.'
prompt 7931 | from cache 7917 | first token after 0.036s | 'The color of the door in room 7 is white.'
prompt 7927 | from cache 7917 | first token after 0.027s | 'The secret code is 4817.'</code></pre>
<p>The first call read almost all 7,927 tokens (only 24, the start of the chat template, were left from the warm-up call) and the first token came after 1.2 s. The next calls had the same first 7,917 tokens, so Ollama took them from the cache, and the first token came after only about <strong>0.03 s, 40 times faster</strong>. This is the same idea as <strong>prompt caching</strong> in cloud APIs (section 5), and OpenAI reports it in the same <code>cached_tokens</code> field.</p>
<p class="note"><strong>Practical rule:</strong> put the long part that does not change (system prompt, documents, examples) at the <strong>start</strong> of the prompt, and the part that changes (the question) at the <strong>end</strong>. A cache can only reuse a shared <em>start</em>: if the first token is different, nothing can be reused.</p>
<h3>Try it yourself</h3>
<ol>
  <li>In experiment 1, move the secret to the <strong>last</strong> line of the text and keep <code>qwen-ctx4096</code>. Does the model find it now? What does that tell you about which part Ollama cut?</li>
  <li>Make a <code>qwen-ctx10000</code> copy with a Modelfile. Is it big enough for <code>long_text(800)</code>? Compare the window with <code>usage.prompt_tokens</code>.</li>
  <li>In experiment 4, put the question <strong>before</strong> the text. What happens to <code>cached_tokens</code> and the time to the first token? Explain why.</li>
  <li>Repeat experiment 3 with <code>qwen2.5:7b</code> (read its numbers with <code>ollama show --verbose</code>). Predict the KV cache per token first, then measure. At which window size does <code>ollama ps</code> stop showing <code>100% GPU</code> on your machine?</li>
</ol>
<p>When you are done, you can delete the copies with <code>ollama rm qwen-ctx256</code> (and the others). The shared weights stay for <code>qwen2.5:1.5b</code>.</p>
</section>
<section class="chapter" id="section-7" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>The <strong>context window</strong> is the token limit for input + output together.</li>
  <li><strong>Prefill</strong> reads the prompt in parallel; <strong>decode</strong> writes one token at a time.</li>
  <li>The <strong>KV cache</strong> stores the keys and values of earlier tokens, so each step only computes the new token.</li>
  <li>KV memory = 2 × layers × KV heads × head size × bytes × tokens × batch. It can be as large as the model itself.</li>
  <li>Long context costs money, memory, speed, and sometimes quality. Use prompt caching and RAG.</li>
  <li>Check <code>usage</code> in every answer: <code>prompt_tokens</code> (was the prompt cut?), <code>completion_tokens</code> and <code>cached_tokens</code>. With Ollama, the window size is a server setting (Modelfile), and <code>ollama ps</code> shows memory, GPU or CPU, and the window. Keep the fixed part of a prompt at the start so the cache can be reused.</li>
</ul>
</section>
