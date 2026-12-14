---
title: "Workflows vs. Agents: When Not to Use an Agent"
description: "Fixed workflows (chains and routers) versus agents that choose their own steps: what each one costs, how to build a support-inbox workflow in plain Python, and a simple rule for choosing."
date: 2026-12-14
topic: "Agents"
num: 2
tags:
  - "Agents"
readingTime: 10
intro: "Not every task needs an agent. If you know the steps in advance, a <strong>workflow</strong>, a fixed sequence of model calls written in your code, is cheaper, faster and much easier to test. In this lesson you build a small support-inbox workflow from the pieces you already have, compare it with an agent, and learn when each one is the right choice."
objectives:
  - "Tell a workflow (code chooses the steps) from an agent (the model chooses the steps)."
  - "Build a chain-and-router workflow from chat(), ask_structured() and a tool."
  - "Choose between a workflow and an agent for a given task."
quiz:
  - question: "What is the main difference between a workflow and an agent?"
    options:
      - "A workflow uses a smaller model"
      - "In a workflow your code fixes the steps; in an agent the model chooses them"
      - "Agents cannot use tools"
      - "Workflows cannot use LLMs"
    answer: 1
    explanation: "Both use models and tools. The question is who decides the next step: your code (workflow) or the model (agent)."
  - question: "Every refund message must be checked against the policy, then answered. Which is the better first choice?"
    options:
      - "A workflow: the steps are always the same"
      - "A free agent with 20 tools"
      - "No LLM at all"
      - "A reasoning model with no tools"
    answer: 0
    explanation: "When the steps are known, write them in code. It is cheaper, faster and each step can be tested alone."
  - question: "When is an agent worth its extra cost?"
    options:
      - "When the number and order of steps depend on the input and cannot be listed in advance"
      - "Always"
      - "When the task has exactly one step"
      - "When you need the cheapest solution"
    answer: 0
    explanation: "Agents shine on open tasks, where you cannot list the steps ahead of time. For fixed steps, a workflow wins."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. Who decides the next step?</h2>
<table>
  <thead><tr><th></th><th>Workflow</th><th>Agent</th></tr></thead>
  <tbody>
    <tr><td>Who chooses the steps</td><td>your code</td><td>the model</td></tr>
    <tr><td>Number of model calls</td><td>fixed, known in advance</td><td>varies with the input</td></tr>
    <tr><td>Cost and speed</td><td>low, predictable</td><td>higher, varies</td></tr>
    <tr><td>Testing</td><td>test each step alone</td><td>test whole runs (traces)</td></tr>
    <tr><td>Handles new kinds of tasks</td><td>no: only the paths you wrote</td><td>yes, within its tools</td></tr>
  </tbody>
</table>
<p>Both use the same pieces: prompts, structured output and tools. The only question is where the control flow lives. Two workflow patterns cover most needs:</p>
<ul>
  <li><strong>Chain:</strong> step 1 → step 2 → step 3, each step one model call (or plain code) with its own small prompt.</li>
  <li><strong>Router:</strong> a first call classifies the input, and your code sends it down a different path per class.</li>
</ul>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. A support-inbox workflow</h2>
<p>A router plus a chain, built only from pieces you already have: the classifier prompt (Practice - Lesson 4), <code>ask_structured()</code> (LLM in Practice - 7) and <code>get_order()</code> (LLM in Practice - 12).</p>
<pre class="output" data-lang="python"><code>import json
from typing import Optional
from pydantic import BaseModel, Field
<span></span>
# chat, load_prompt: llm.py (Practice - Lesson 4); ask_structured: LLM in Practice - 7
# get_order: the stub from LLM in Practice - 12
class OrderRef(BaseModel):
    order_id: Optional[str] = Field(description="Order id like A1234, or null if none is given")
<span></span>
REPLY_SYSTEM = """You write short, polite replies in Vietnamese for an online shop.
Use only the facts inside &lt;order&gt;. If there is no order data, ask for the order id."""
<span></span>
def handle(message: str) -&gt; dict:
    # step 1 (router): classify
    label = chat([{"role": "user", "content": load_prompt("classify_v3", message=message)}]).strip().lower()
    if label not in ("delivery", "refund"):
        return {"label": label, "reply": None}              # other paths: a person, or later work
    # step 2: extract the order id
    ref = ask_structured(OrderRef, [{"role": "system", "content": "Extract the order id."},
                                    {"role": "user", "content": message}])
    # step 3: plain code, no model: look up the order
    order = get_order(ref.order_id) if ref.order_id else None
    # step 4: draft the reply
    reply = chat([{"role": "system", "content": REPLY_SYSTEM},
                  {"role": "user", "content": f"&lt;order&gt;{json.dumps(order, ensure_ascii=False)}&lt;/order&gt;\n"
                                              f"&lt;message&gt;{message}&lt;/message&gt;"}])
    return {"label": label, "order_id": ref.order_id, "reply": reply}
<span></span>
print(handle("Đơn A1234 của mình bao giờ tới vậy shop?"))</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>{'label': 'delivery', 'order_id': 'A1234', 'reply': 'Chào bạn, đơn A1234 (Áo thun size M) đã được gửi qua GHN và dự kiến giao ngày 16/12/2026. Cảm ơn bạn đã chờ!'}</code></pre>
<p>Four steps, always in this order, at most three model calls. Each step can be tested alone: the classifier with its test set, the extraction with field scores (LLM in Practice - 9), the reply by reading. Step 3 uses no model at all: when code can do a step, let code do it.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Where the workflow breaks</h2>
<p>Now a customer writes: "Đơn A1234 bị giao trễ, còn đơn B7781 thì nồi bị nứt, mình muốn trả. Được hoàn bao nhiêu tiền?" That is two orders, a delivery problem and a refund, plus a calculation that depends on a policy. The workflow above handles one label and one order. You could add more branches, but each new kind of message needs new code.</p>
<p>An agent with <code>get_order</code>, <code>get_refund_policy</code> and <code>calculate</code> can handle it without new code: it looks up both orders, reads the policy, computes the amount and writes one reply. The price: more model calls, a cost that changes from message to message, and runs that are harder to test.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. A rule for choosing</h2>
<ol>
  <li><strong>Can you list the steps in advance?</strong> Write a workflow.</li>
  <li><strong>Are there a few known kinds of input?</strong> A router with one workflow per kind.</li>
  <li><strong>Do the steps really depend on the input, in ways you cannot list?</strong> Use an agent, with as few tools as possible.</li>
  <li><strong>Mix them.</strong> A common, robust design: a workflow outside, and an agent for one hard step inside it. For example, route with a classifier, and use an agent only for the "complex refund" path.</li>
</ol>
<p class="note"><strong>Start with the simplest thing that works.</strong> One well-tested prompt beats a workflow, and a workflow beats an agent, whenever they solve the task. Add freedom only when a test shows you need it.</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>chat(messages)</code>, <code>load_prompt(name, **values)</code> from <code>agent-lab/llm.py</code> (Practice - Lesson 4).</li>
  <li><code>ask_structured(model_cls, messages)</code>: structured output with validation and retries (LLM in Practice - 7).</li>
  <li><code>Optional[...]</code> for fields that may be null (LLM in Practice - 7, 10).</li>
  <li><code>get_order(order_id)</code>: the order stub (LLM in Practice - 12).</li>
</ul>
</div>
<ol>
  <li>Run <code>handle()</code> on five messages: two delivery, two refund, one other. Count the model calls per message.</li>
  <li>Run it on the two-order message from section 3. Which step goes wrong first?</li>
  <li>For each of these, decide workflow or agent, and write one sentence why: (a) translate every review to English; (b) answer "is this item in stock, and when can it arrive in Đà Nẵng?"; (c) plan a 3-day trip with a budget, using search and maps tools.</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p>Print the result of each step. <code>OrderRef</code> has room for one id, so one of the two orders is lost already at step 2, before the model writes any reply.</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Workflow: your code fixes the steps. Agent: the model chooses them.</li>
  <li>Workflows are cheaper, faster and easier to test; agents handle inputs you cannot plan for.</li>
  <li>Chain and router cover most workflows; let plain code do every step it can.</li>
  <li>Start simple, and add an agent only for the part that really needs it.</li>
</ul>
</section>
