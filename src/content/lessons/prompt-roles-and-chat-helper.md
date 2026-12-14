---
title: "Roles, System Prompts and a chat() Helper"
description: "A short recall of the system, user and assistant roles, how to write a clear system prompt, and one small chat() helper you will reuse for the rest of the course."
date: 2026-12-14
topic: "LLM in Practice"
num: 1
tags:
  - "LLM in Practice"
  - "Prompting"
readingTime: 10
intro: "From now on, the model is one part of a program you build. The prompt is how you tell that part what to do, so a prompt is a kind of code. In this lesson you recall the three roles, learn what a good <strong>system prompt</strong> contains, and write one small <code>chat()</code> helper that you will use in every lesson after this one."
objectives:
  - "Use the system, user and assistant roles for the right jobs."
  - "Write a system prompt with a task, rules and an output format."
  - "Write a chat() helper that works with Ollama and with a cloud model."
quiz:
  - question: "Where should the rules that hold for the whole conversation go?"
    options:
      - "In the system message"
      - "In every user message"
      - "In an assistant message"
      - "In the model name"
    answer: 0
    explanation: "The system message sets the job and the rules for the whole conversation. User messages carry the input of one turn."
  - question: "Your system prompt says only \"Classify the message.\" The model answers with a long friendly paragraph. What is missing?"
    options:
      - "A higher temperature"
      - "A list of allowed labels and an exact output format"
      - "An assistant message at the start"
      - "A bigger context window"
    answer: 1
    explanation: "The model cannot guess your labels or that your code needs one word. Say which labels exist and exactly what to reply."
  - question: "Why does chat() use temperature=0 by default?"
    options:
      - "It makes the model smarter"
      - "For tasks like classification you want the most likely answer and fewer surprises between runs"
      - "Ollama needs it"
      - "It makes answers longer"
    answer: 1
    explanation: "With temperature 0 the model takes the most likely token each time (LLM Basics - 5). For tasks with one right answer, that is what you want."
  - question: "What do you change to run the same chat() code on a cloud model instead of Ollama?"
    options:
      - "Only the client (base_url and key) and the model name"
      - "The whole message format"
      - "You must use a different library"
      - "Nothing; it switches by itself"
    answer: 0
    explanation: "Both servers speak the same OpenAI API, so only the client and the model name change (Setup - OpenAI API, Setup - Ollama)."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. A prompt is code</h2>
<p>In a chat window, a vague question still gets a useful answer, because you read it and ask again. In a program, nobody reads the answer before the next step uses it. If the model replies "Sure! I think this is about delivery." when your code expects <code>delivery</code>, the next step breaks.</p>
<p>So in this part of the course we write prompts like code: clear, tested and kept in files. A good prompt for a task usually has four parts:</p>
<table>
  <thead><tr><th>Part</th><th>What it says</th><th>Example</th></tr></thead>
  <tbody>
    <tr><td>Task</td><td>what the model does</td><td>"Classify one customer message."</td></tr>
    <tr><td>Context</td><td>what it needs to know</td><td>"Messages come from a Vietnamese online shop."</td></tr>
    <tr><td>Rules</td><td>the limits</td><td>"Use only these labels: delivery, refund, account, product, other."</td></tr>
    <tr><td>Output format</td><td>exactly what to return</td><td>"Reply with the label only, in lower case."</td></tr>
  </tbody>
</table>
<p>The task we use in this unit: sort the messages of a shop's support inbox into five labels. You will build a full support inbox agent in Big exercise B, so this is a real first step.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. The three roles, a short recall</h2>
<p>You met the <code>messages</code> list in <a href="../setup-ollama/">Setup - Ollama</a>, section 12. Each message has a <code>role</code> and a <code>content</code>:</p>
<table>
  <thead><tr><th>Role</th><th>Who writes it</th><th>Use it for</th></tr></thead>
  <tbody>
    <tr><td><code>system</code></td><td>you, the developer</td><td>the job and the rules for the whole conversation</td></tr>
    <tr><td><code>user</code></td><td>the user (or your code)</td><td>the input of this turn: a question, a message to classify</td></tr>
    <tr><td><code>assistant</code></td><td>the model (or you, for examples)</td><td>earlier answers, and example answers in few-shot prompts (next lesson)</td></tr>
  </tbody>
</table>
<p>The model sees all messages as one long text, joined by its chat template (LLM Basics - 4). Nothing is secret or "stronger" by magic, but models are trained to follow the system message more closely than the rest. Put rules there, and put the data in the user message.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Weak and strong system prompts</h2>
<p>We use <code>qwen2.5:7b</code> in this unit (<code>ollama pull qwen2.5:7b</code>, about 4.7 GB; you used it in Practice - Lesson 3). It follows instructions much better than <code>qwen2.5:1.5b</code>. Here are two system prompts for the same message:</p>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
<span></span>
WEAK = "Classify the message."
STRONG = """You sort messages for the support inbox of a Vietnamese online shop.
Labels:
- delivery: where is my order, late or lost parcels, shipping
- refund: returns, money back, broken or wrong items
- account: login, password, profile, phone number
- product: questions about a product before or after buying
- other: anything else, such as thanks or spam
Reply with exactly one label, in lower case, and nothing else."""
<span></span>
message = "Áo bị rách ở tay, tôi muốn trả hàng và lấy lại tiền."
for name, system in [("weak", WEAK), ("strong", STRONG)]:
    r = client.chat.completions.create(
        model="qwen2.5:7b", temperature=0,
        messages=[{"role": "system", "content": system},
                  {"role": "user", "content": message}])
    print(f"{name:6} -&gt; {r.choices[0].message.content!r}")</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>weak   -&gt; 'This message is a complaint about a damaged product. The customer wants to return the shirt and get a refund.'
strong -&gt; 'refund'</code></pre>
<p>The weak prompt gives a correct but useless answer: your code cannot route a paragraph. The strong prompt names the labels, says what each one means, and fixes the output format. The one-line description of each label matters most: it decides the hard cases, such as a broken item (refund, not product).</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. A chat() helper</h2>
<p>You will call the model hundreds of times in this course. Put the call in one small function, so every lesson uses the same settings and you can switch models in one place:</p>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
# For a cloud model instead: client = OpenAI()  (reads OPENAI_API_KEY), and a cloud model name.
MODEL = "qwen2.5:7b"
<span></span>
def chat(messages: list[dict], model: str = MODEL, temperature: float = 0, **kwargs) -&gt; str:
    """Send messages, return the answer text."""
    r = client.chat.completions.create(
        model=model, messages=messages, temperature=temperature, **kwargs)
    return r.choices[0].message.content
<span></span>
def classify(message: str) -&gt; str:
    return chat([{"role": "system", "content": STRONG},
                 {"role": "user", "content": message}]).strip().lower()
<span></span>
for m in ["Đơn hàng của tôi đã 5 ngày rồi mà vẫn chưa thấy giao.",
          "Tôi không đăng nhập được, app báo sai mật khẩu.",
          "Cảm ơn shop, hàng đẹp lắm!"]:
    print(classify(m), "|", m)</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>delivery | Đơn hàng của tôi đã 5 ngày rồi mà vẫn chưa thấy giao.
account | Tôi không đăng nhập được, app báo sai mật khẩu.
other | Cảm ơn shop, hàng đẹp lắm!</code></pre>
<ul>
  <li><strong><code>temperature=0</code></strong> by default: for a task with one right answer, take the most likely token (LLM Basics - 5). Pass another value when you want variety.</li>
  <li><strong><code>**kwargs</code></strong> passes any other setting straight to the API, for example <code>max_tokens=5</code> (LLM Basics - 6).</li>
  <li><strong><code>.strip().lower()</code></strong>: a cheap clean-up, because models sometimes add a space or a capital letter. Never trust the raw text blindly.</li>
</ul>
</section>
<section class="chapter" id="section-5" data-level="nice">
<h2>5. Common mistakes</h2>
<ul>
  <li><strong>Rules that fight each other:</strong> "Be short" and "Explain your answer" in one prompt. The model picks one, and you do not know which.</li>
  <li><strong>Only "don't":</strong> "Don't write long answers" is weaker than "Reply in one sentence". Say what to do.</li>
  <li><strong>Several jobs in one prompt:</strong> classify, extract and reply at once. Split them into steps; each step is easier to test (you do this in Big exercise B).</li>
  <li><strong>Data mixed into the rules:</strong> put the message in the user role, not inside the system prompt. Lesson 3 shows how to mark it clearly.</li>
</ul>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>6. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>client.chat.completions.create(model=..., messages=[...])</code>: send messages, get one answer (Setup - Ollama).</li>
  <li><code>temperature</code>: 0 = always the most likely token (LLM Basics - 5).</li>
  <li><code>max_tokens</code>: the longest answer, in tokens (LLM Basics - 6).</li>
  <li><code>r.choices[0].message.content</code>: the answer text (Setup - Ollama).</li>
  <li><code>chat(messages, model=..., temperature=..., **kwargs)</code>: the helper from section 4.</li>
</ul>
</div>
<ol>
  <li>Run <code>classify()</code> with the <code>WEAK</code> prompt and with <code>STRONG</code> on the three messages in section 4. How many answers are exactly one label each time?</li>
  <li>Remove the one-line descriptions from <code>STRONG</code> (keep only the five label names). Find one message whose label changes.</li>
  <li>Run the same <code>classify()</code> with <code>qwen2.5:1.5b</code> by passing <code>model=</code>. Which mistakes does the small model make?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p>Try messages that sit between two labels: "Máy xay bị hỏng sau 2 ngày" (product or refund?), "Shipper làm vỡ hàng" (delivery or refund?).</p></div>
</details>
<details class="lab">
  <summary>Hint for exercise 3</summary>
  <div class="demo"><p><code>chat()</code> already takes a <code>model</code> argument; add a <code>model</code> parameter to <code>classify()</code> and pass it on.</p></div>
</details>
</section>
<section class="chapter" id="section-7" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>In a program, a prompt is code: give it a task, context, rules and an exact output format.</li>
  <li>Rules go in the <code>system</code> message; the input of each turn goes in a <code>user</code> message.</li>
  <li>Describe every label in one line: the descriptions decide the hard cases.</li>
  <li>Use one <code>chat()</code> helper for every call, with <code>temperature=0</code> by default. To change model or server, change one line.</li>
</ul>
</section>
