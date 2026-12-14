---
title: "Start agent-lab: a chat() Helper and Three Prompt Versions"
description: "Small practice for Lesson 4: start the agent-lab repo with llm.py, then improve a weak Vietnamese classification prompt in three versions and keep the best one by its score."
date: 2026-12-14
topic: "LLM in Practice"
num: 5
kind: "practice"
label: "Practice - Lesson 4"
tags:
  - "LLM in Practice"
  - "Prompting"
readingTime: 10
intro: "This practice puts Lesson 4 (LLM in Practice - 1 to 5) together and starts <code>agent-lab/</code>, the one repo you grow until the end of the course. You write <code>llm.py</code> with <code>chat()</code> and a prompt loader, then turn a weak prompt into three better versions and keep the winner by its score. It takes about one to two hours."
objectives:
  - "Create agent-lab/llm.py with chat(), load_prompt() and score()."
  - "Write three prompt versions: clear roles, few-shot, and structured."
  - "Choose the best version with a test set, not by feel."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. The task</h2>
<p>A shop's support inbox gets messages in Vietnamese and English. Your classifier must give one of five labels: <code>delivery</code>, <code>refund</code>, <code>account</code>, <code>product</code>, <code>other</code>. Start from this weak prompt, saved as <code>prompts/classify_v0.txt</code>:</p>
<pre class="output" data-lang="text"><code>What is this message about? {message}</code></pre>
<p>Use these ten messages as your test set (they are new: not the ones from the lessons):</p>
<pre class="output" data-lang="python"><code>TESTS = [
    ("Mình đặt hàng từ thứ 2 mà giờ vẫn chưa nhận được.", "delivery"),
    ("Giày bị sai màu so với hình, mình muốn đổi.", "refund"),
    ("App cứ bắt đăng nhập lại hoài, phải làm sao?", "account"),
    ("Nồi chiên này dùng được trên bếp từ không?", "product"),
    ("Can I change the delivery address for order B7781?", "delivery"),
    ("Tiền hoàn trả của mình bao lâu thì về ví?", "refund"),
    ("I want to delete my account and all my data.", "account"),
    ("Áo này có size XXL không shop?", "product"),
    ("Shop ơi, chúc mừng năm mới!", "other"),
    ("Hộp bị móp và cái bình bên trong bị nứt.", "refund"),
]</code></pre>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Steps</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")</code>, or <code>OpenAI()</code> for the cloud: the client (Setup - Ollama, Setup - OpenAI API).</li>
  <li><code>client.chat.completions.create(model=..., messages=[...], temperature=0)</code>; answer in <code>r.choices[0].message.content</code> (Setup - Ollama, LLM Basics - 5).</li>
  <li>System, user and assistant roles; few-shot as user/assistant pairs (LLM in Practice - 1 and 2).</li>
  <li>XML tags around data, Markdown sections in long prompts, <code>str.format</code> templates with <code>{{ }}</code> for literal braces (LLM in Practice - 3).</li>
  <li><code>Path(...).read_text(encoding="utf-8")</code>, <code>load_prompt()</code> and exact-match <code>score()</code> (LLM in Practice - 5).</li>
</ul>
</div>
<ol>
  <li>Create the folder <code>agent-lab/</code> with <code>llm.py</code> and <code>prompts/</code>. Put <code>chat()</code>, <code>load_prompt()</code> and <code>score()</code> in <code>llm.py</code>. The model name and the server come from one place at the top of the file.</li>
  <li>Score <code>classify_v0</code>. Write down the score and the kinds of mistakes.</li>
  <li><strong>v1, clear roles:</strong> a system-style text with the task, the five labels with one-line descriptions, and the exact output format.</li>
  <li><strong>v2, few-shot:</strong> v1 plus one example per label, written in the file under <code># Examples</code>. Use hard cases, and none of the test messages.</li>
  <li><strong>v3, structured:</strong> v2 rewritten with Markdown sections (Role, Labels, Rules, Examples, Output) and the message inside <code>&lt;message&gt;</code> tags.</li>
  <li>Score all four versions. Keep the best one as <code>classify_v3.txt</code> (rename if another version won), and write three lines: the scores, the mistake that remains, and what you would try next.</li>
</ol>
<details class="lab">
  <summary>Hint for step 1</summary>
  <div class="demo"><p>Let <code>score()</code> take the model name as a parameter with <code>MODEL</code> as the default. Then you can compare models later without changing the file.</p></div>
</details>
<details class="lab">
  <summary>Hint for steps 4 and 5</summary>
  <div class="demo"><p>Good hard cases here: a wrong colour or size (refund, not product), a change of address (delivery, not account), and a size question before buying (product). If v2 gets worse than v1, check that the example answers are exactly one lower-case label each.</p></div>
</details>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Check yourself</h2>
<p>You are done when you have:</p>
<ul>
  <li><code>agent-lab/llm.py</code>, with the server and model set in one place;</li>
  <li>four prompt files and a score for each, computed at <code>temperature=0</code>;</li>
  <li>three lines on the winner and the mistake that remains.</li>
</ul>
<p>What to expect (example numbers; yours will differ): v0 scores 0–20%, because the model answers in sentences. v1 jumps to about 70–80%. v2 and v3 reach 80–100% with <code>qwen2.5:7b</code>; the last mistakes are usually "wrong colour" and "change address". With ten items, a one-point difference between v2 and v3 is not proof: keep the simpler one, or add more tests.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Solution sketch</h2>
<p>Try it yourself first. Open this only if you get stuck.</p>
<details class="lab">
  <summary>Show a solution sketch</summary>
<pre class="output" data-lang="python"><code># agent-lab/llm.py
from pathlib import Path
from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
# Cloud: client = OpenAI()  (reads OPENAI_API_KEY), and MODEL = a cloud model name.
MODEL = "qwen2.5:7b"
PROMPTS = Path(__file__).parent / "prompts"
<span></span>
def chat(messages: list[dict], model: str = MODEL, temperature: float = 0, **kwargs) -&gt; str:
    r = client.chat.completions.create(
        model=model, messages=messages, temperature=temperature, **kwargs)
    return r.choices[0].message.content
<span></span>
def load_prompt(name: str, **values) -&gt; str:
    return (PROMPTS / f"{name}.txt").read_text(encoding="utf-8").format(**values)
<span></span>
def score(prompt_name: str, tests: list[tuple[str, str]], model: str = MODEL) -&gt; float:
    right = 0
    for message, expected in tests:
        got = chat([{"role": "user", "content": load_prompt(prompt_name, message=message)}],
                   model=model).strip().lower()
        right += got == expected
        if got != expected:
            print(f"  [{prompt_name}] expected {expected:8} got {got[:30]!r:32} | {message[:40]}")
    return right / len(tests)</code></pre>
<pre class="output" data-lang="python"><code># run_classify.py
from llm import score
from tests_classify import TESTS     # the list from section 1
<span></span>
for name in ["classify_v0", "classify_v1", "classify_v2", "classify_v3"]:
    print(f"{name}: {score(name, TESTS):.0%}")</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>  [classify_v0] expected delivery got 'this message is about a delaye' | Mình đặt hàng từ thứ 2 mà giờ vẫn chưa n
  ... (8 more lines like this)
classify_v0: 10%
  [classify_v1] expected refund   got 'product'                        | Giày bị sai màu so với hình, mình muốn đ
  [classify_v1] expected delivery got 'account'                        | Can I change the delivery address for or
classify_v1: 80%
  [classify_v2] expected delivery got 'account'                        | Can I change the delivery address for or
classify_v2: 90%
classify_v3: 100%</code></pre>
<p>A part of <code>classify_v3.txt</code>, the examples section (in the file, each example is a message and its label):</p>
<pre class="output" data-lang="text"><code># Examples
&lt;message&gt;Shipper làm vỡ cái ly, tôi muốn được hoàn tiền.&lt;/message&gt;
refund
&lt;message&gt;Đổi giúp mình địa chỉ nhận hàng sang quận 3 nhé.&lt;/message&gt;
delivery</code></pre>
</details>
</section>
