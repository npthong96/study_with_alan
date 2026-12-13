---
title: "Set Up and Call the OpenAI API"
description: "Setup guide: create an OpenAI API key, keep it secret, install the openai SDK, make your first call, stream the answer, handle errors and estimate the cost."
date: 2026-12-13
topic: "Setup"
num: 1
kind: "guide"
label: "Setup - OpenAI API"
tags:
  - "Setup"
readingTime: 12
intro: "Many lessons and practices call a model with the <code>openai</code> Python SDK. This guide sets it up once: an API key kept out of your code, a small Python project, a first call, streaming, error handling and a cost estimate. It takes about 30 minutes. If you only want free local models, read <a href=\"../setup-ollama/\">Setup - Ollama</a> instead: the code is almost the same."
objectives:
  - "Create an OpenAI API key and keep it out of your code and out of Git."
  - "Make a chat call with the openai SDK and read the answer, the finish reason and the token usage."
  - "Stream an answer and handle the common errors with retries and timeouts."
  - "Estimate the cost of a call from its token usage."
quiz:
  - question: "Where should you keep your OpenAI API key?"
    options:
      - "In your Python file, so it is easy to find"
      - "In a .env file that is listed in .gitignore, or in an environment variable"
      - "In the JavaScript of your website"
      - "In the README of your GitHub repository"
    answer: 1
    explanation: "Anyone who has the key can spend your money. Keep it in an environment variable or a .env file that Git ignores, and never put it in code, a website or a repository."
  - question: "A call returns finish_reason = \"length\". What does it mean?"
    options:
      - "The answer is complete"
      - "The prompt was too long and was rejected"
      - "The model stopped because it reached max_tokens, so the answer is probably cut off"
      - "The model hit a stop sequence"
    answer: 2
    explanation: "\"length\" means the token limit stopped the answer. \"stop\" means the model finished by itself or hit a stop sequence."
  - question: "Your script gets a RateLimitError (HTTP 429). What is the best first reaction?"
    options:
      - "Create a new API key"
      - "Wait and retry with backoff; the SDK already retries a few times, and you can raise max_retries"
      - "Switch off streaming"
      - "Lower the temperature"
    answer: 1
    explanation: "429 means too many requests or tokens per minute, or no credit left. Waiting and retrying fixes the first case; check your billing page for the second."
references:
  - "<a href=\"https://platform.openai.com/docs/quickstart\">OpenAI developer quickstart</a>."
  - "<a href=\"https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety\">Best practices for API key safety</a> (OpenAI Help Center)."
  - "<a href=\"https://github.com/openai/openai-python\">openai-python on GitHub</a>: install, streaming, errors, retries and timeouts."
  - "<a href=\"https://platform.openai.com/docs/models\">OpenAI models</a> and <a href=\"https://openai.com/api/pricing/\">API pricing</a>."
---

<section class="chapter" id="section-1">
<h2>1. What you need</h2>
<ul>
  <li><strong>An OpenAI platform account</strong> at <a href="https://platform.openai.com/">platform.openai.com</a>. The API is billed <strong>separately</strong> from a ChatGPT subscription: you add credit or a payment method in <em>Settings → Billing</em>.</li>
  <li><strong>A budget limit.</strong> In the billing or project settings, set a monthly budget and an email alert. A bug in a loop can make thousands of calls.</li>
  <li><strong>Python 3.10 or newer.</strong></li>
</ul>
<p class="note">The API key is like a credit card number. Anyone who has it can spend your credit. Never put it in code, on a website or in a Git repository.</p>
</section>
<section class="chapter" id="section-2">
<h2>2. Create an API key and keep it secret</h2>
<ol>
  <li>Open <em>API keys</em> in the platform dashboard and create a new <strong>secret key</strong> for one project. Give it a clear name, such as <code>study-laptop</code>.</li>
  <li>Copy it once. You cannot see it again later; if you lose it, create a new one.</li>
  <li>Make a project folder with a Python virtual environment, and save the key in a <code>.env</code> file:</li>
</ol>
<pre class="output"><code>mkdir llm-study &amp;&amp; cd llm-study
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install openai python-dotenv
# Keep secrets and the virtual environment out of Git
printf ".env\n.venv/\n" &gt;&gt; .gitignore</code></pre>
<p>The <code>.env</code> file (one line per setting, no quotes needed):</p>
<pre class="output"><code>OPENAI_API_KEY=sk-proj-...your key...
OPENAI_MODEL=a-small-model-name</code></pre>
<p>Choose a <strong>small, cheap model</strong> from the <a href="https://platform.openai.com/docs/models">Models page</a> for <code>OPENAI_MODEL</code>. Model names change often, so this guide reads the name from <code>.env</code> instead of writing it in the code.</p>
<p>If a key leaks (for example, you pushed it to GitHub), <strong>delete it at once</strong> on the API keys page and create a new one. Deleting the commit is not enough: the key is already in the history.</p>
</section>
<section class="chapter" id="section-3">
<h2>3. Your first call</h2>
<p>The SDK reads <code>OPENAI_API_KEY</code> from the environment by itself. <code>load_dotenv()</code> copies the lines of <code>.env</code> into the environment.</p>
<pre class="output"><code>import os
from dotenv import load_dotenv
from openai import OpenAI
<span></span>
load_dotenv()                      # reads .env into os.environ
client = OpenAI()                  # uses OPENAI_API_KEY
MODEL = os.environ["OPENAI_MODEL"]
<span></span>
resp = client.chat.completions.create(
    model=MODEL,
    messages=[
        {"role": "system", "content": "You are a helpful assistant. Answer in Vietnamese."},
        {"role": "user", "content": "Giải thích token là gì trong một câu."},
    ],
    max_tokens=80,
)
print(resp.choices[0].message.content)
print("finish:", resp.choices[0].finish_reason)        # "stop" or "length"
print("tokens:", resp.usage.prompt_tokens, "in,", resp.usage.completion_tokens, "out")</code></pre>
<p>Check the parts of the answer you will use again and again:</p>
<ul>
  <li><code>choices[0].message.content</code>: the text.</li>
  <li><code>choices[0].finish_reason</code>: <code>"stop"</code> = finished, <code>"length"</code> = cut off by <code>max_tokens</code> (LLM Basics - 7).</li>
  <li><code>usage</code>: input and output tokens. This is what you pay for (LLM Basics - 14).</li>
</ul>
<p>To see which models your key can use:</p>
<pre class="output"><code>print(sorted(m.id for m in client.models.list().data))</code></pre>
<p><strong>Chat Completions or Responses?</strong> OpenAI also has a newer <strong>Responses API</strong> (<code>client.responses.create(model=MODEL, input="...")</code>, then <code>resp.output_text</code>), with built-in tools and conversation state. This course mostly uses <strong>Chat Completions</strong>, because Ollama, vLLM, llama.cpp and many other servers offer the same format, so one piece of code works with all of them.</p>
<p class="note"><strong>Some reasoning models reject sampling settings.</strong> If you get a <code>BadRequestError</code> about <code>temperature</code>, <code>top_p</code> or <code>max_tokens</code>, remove that setting or use <code>max_completion_tokens</code> instead. The error message says which parameter is not supported.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. Streaming</h2>
<p>With <code>stream=True</code> you get the answer piece by piece, so the user sees text sooner (LLM Basics - 7). Ask for usage in the last chunk with <code>stream_options</code>:</p>
<pre class="output"><code>import time
<span></span>
start, first = time.perf_counter(), None
stream = client.chat.completions.create(
    model=MODEL,
    messages=[{"role": "user", "content": "Count from 1 to 5."}],
    stream=True,
    stream_options={"include_usage": True},
)
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        first = first or time.perf_counter()
        print(chunk.choices[0].delta.content, end="", flush=True)
    if chunk.usage:                # only the last chunk has usage
        print("\noutput tokens:", chunk.usage.completion_tokens)
print(f"time to first token: {first - start:.2f}s")</code></pre>
</section>
<section class="chapter" id="section-5">
<h2>5. Errors, retries and timeouts</h2>
<p>Network calls fail sometimes. The SDK already retries some errors (connection problems, 429, 5xx) <strong>2 times</strong> with backoff. You can change that and add a timeout:</p>
<pre class="output"><code>import openai
<span></span>
client = OpenAI(max_retries=4, timeout=30.0)   # seconds per request
<span></span>
try:
    resp = client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": "Hi"}], max_tokens=20,
    )
except openai.AuthenticationError:      # 401: wrong or deleted key
    print("Check OPENAI_API_KEY in .env")
except openai.RateLimitError:           # 429: too fast, or no credit left
    print("Slow down, or check your billing page")
except openai.BadRequestError as e:     # 400: a wrong parameter or a prompt that is too long
    print("Bad request:", e.message)
except openai.APIConnectionError:       # no internet, proxy or DNS problem
    print("Cannot reach the API")</code></pre>
<table>
  <thead><tr><th>Error</th><th>HTTP</th><th>Usual cause</th><th>What to do</th></tr></thead>
  <tbody>
    <tr><td><code>AuthenticationError</code></td><td>401</td><td>wrong, deleted or missing key</td><td>check <code>.env</code> and <code>load_dotenv()</code></td></tr>
    <tr><td><code>RateLimitError</code></td><td>429</td><td>too many requests or tokens per minute; no credit</td><td>retry with backoff; check billing</td></tr>
    <tr><td><code>BadRequestError</code></td><td>400</td><td>unknown parameter, context too long</td><td>read the message; shorten the prompt</td></tr>
    <tr><td><code>NotFoundError</code></td><td>404</td><td>model name does not exist for your key</td><td>check <code>client.models.list()</code></td></tr>
    <tr><td><code>APIConnectionError</code>, <code>APITimeoutError</code></td><td>–</td><td>network</td><td>retry; raise the timeout</td></tr>
  </tbody>
</table>
</section>
<section class="chapter" id="section-6">
<h2>6. Estimate the cost</h2>
<p>Prices are listed per <strong>1 million tokens</strong>, with different prices for input and output. Copy the numbers for your model from the <a href="https://openai.com/api/pricing/">pricing page</a>:</p>
<pre class="output"><code>PRICE_IN, PRICE_OUT = 0.15, 0.60    # example USD per 1M tokens: use your model's real prices
<span></span>
def cost_usd(usage) -&gt; float:
    return (usage.prompt_tokens * PRICE_IN + usage.completion_tokens * PRICE_OUT) / 1_000_000
<span></span>
print(f"this call: ${cost_usd(resp.usage):.6f}, 1,000 like it: ${1000 * cost_usd(resp.usage):.2f}")</code></pre>
<p>Remember that Vietnamese text uses more tokens than English (LLM Basics - 1), and that output tokens usually cost several times more than input tokens.</p>
</section>
<section class="chapter" id="section-7">
<h2>7. One client for every model</h2>
<p>The same code can call a local model. Only <code>base_url</code>, the key and the model name change:</p>
<pre class="output"><code># OpenAI (cloud)
client = OpenAI()                                                       # key from .env
# Ollama (local): see Setup - Ollama
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")</code></pre>
<p>The SDK also reads <code>OPENAI_BASE_URL</code> from the environment. So you can switch a whole script between cloud and local by changing <code>.env</code> only.</p>
</section>
<section class="chapter" id="section-8">
<h2>8. Check yourself</h2>
<p>Your setup is ready when:</p>
<ul>
  <li><code>git status</code> does not show <code>.env</code>;</li>
  <li>the first-call script prints an answer, <code>finish: stop</code> and the token counts;</li>
  <li>the streaming script prints the text piece by piece and a time to first token;</li>
  <li>with a wrong key in <code>.env</code>, the error script prints “Check OPENAI_API_KEY”;</li>
  <li>you have set a monthly budget on the platform.</li>
</ul>
</section>
<section class="chapter" id="section-9">
<h2>Key takeaways</h2>
<ul>
  <li>The API key is money: keep it in <code>.env</code> (ignored by Git) or an environment variable, and set a budget limit.</li>
  <li><code>client.chat.completions.create()</code> returns the text, the <code>finish_reason</code> and the token <code>usage</code>. Check all three.</li>
  <li>The SDK retries some errors for you. Add a timeout, and handle 401, 429 and 400 clearly.</li>
  <li>Cost = input tokens × input price + output tokens × output price, with prices per 1 million tokens.</li>
  <li>Chat Completions code also works with local servers: change only <code>base_url</code>, the key and the model.</li>
</ul>
</section>
