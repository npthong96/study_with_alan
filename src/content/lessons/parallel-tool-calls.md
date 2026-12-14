---
title: "Several Tools, Several Calls, and tool_choice"
description: "Give the model more than one tool, handle several tool calls in one reply, look tools up by name, and control tool use with tool_choice."
date: 2026-12-14
topic: "LLM in Practice"
num: 13
tags:
  - "LLM in Practice"
  - "Tools"
readingTime: 10
intro: "Real assistants have several tools, and one question can need more than one call: \"Where are my orders A1234 and B7781?\" In this lesson the model asks for <strong>several calls in one reply</strong>, your code runs each one by looking it up by name, and you learn <code>tool_choice</code> to force or forbid tool use."
objectives:
  - "Offer several tools and run the right function by its name."
  - "Handle several tool calls in one reply, each with its own tool message."
  - "Use tool_choice to let the model choose, force a tool, or forbid tools."
quiz:
  - question: "The model's reply has three tool_calls. How many tool messages must you add?"
    options:
      - "One, with all the results together"
      - "Three, one per call, each with its own tool_call_id"
      - "None; the model already knows the results"
      - "Only one for the first call"
    answer: 1
    explanation: "Every call needs its own result message, linked by its id. A missing result usually makes the API reject the next request."
  - question: "What does tool_choice=\"none\" do?"
    options:
      - "Removes the tools from the server"
      - "The model must answer in text and may not call a tool in this reply"
      - "The model must call a tool"
      - "The model picks a random tool"
    answer: 1
    explanation: "\"none\" forbids tool calls for this request; \"auto\" lets the model choose; \"required\" forces at least one call."
  - question: "Why look up the function in a dictionary by its name?"
    options:
      - "The model writes the name as text, so code needs a safe way to find the matching Python function"
      - "Dictionaries are faster than functions"
      - "The API needs a dictionary"
      - "To make the model choose better"
    answer: 0
    explanation: "A dict from name to function lets you run exactly the tools you allow, and makes an unknown name easy to catch."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. A second tool</h2>
<p>Models are bad at exact arithmetic (LLM in Practice - 4). So we give our support assistant a small calculator. The parameters use <code>Literal</code> for the operator, so the schema has an enum and the model cannot invent an operator (LLM in Practice - 7):</p>
<pre class="output" data-lang="python"><code>from typing import Literal
from pydantic import BaseModel, Field
<span></span>
class CalculateArgs(BaseModel):
    a: float = Field(description="First number")
    b: float = Field(description="Second number")
    op: Literal["+", "-", "*", "/"] = Field(description="The operation")
<span></span>
def calculate(a: float, b: float, op: str) -&gt; dict:
    if op == "+": return {"result": a + b}
    if op == "-": return {"result": a - b}
    if op == "*": return {"result": a * b}
    return {"result": a / b}           # b == 0 raises ZeroDivisionError: see LLM in Practice - 14
<span></span>
# tool_from_model, GetOrderArgs, GET_ORDER: LLM in Practice - 11; get_order: LLM in Practice - 12
CALCULATE = tool_from_model(
    "calculate", "Exact arithmetic on two numbers. Use it for every sum, difference, product or division.",
    CalculateArgs)
<span></span>
TOOLS = [GET_ORDER, CALCULATE]
FUNCTIONS = {"get_order": (GetOrderArgs, get_order),
             "calculate": (CalculateArgs, calculate)}</code></pre>
<p><code>FUNCTIONS</code> maps each tool name to its argument class and its Python function. The model writes the name as text; the dict turns that text into the function to run, and only the functions you put in it can ever run.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Several calls in one reply</h2>
<p>When a question needs several independent lookups, a model trained for tools can ask for all of them at once: <code>message.tool_calls</code> then has several entries. Your code runs each one and adds <strong>one tool message per call</strong>.</p>
<pre class="output" data-lang="python"><code>import json
<span></span>
# client, MODEL, SYSTEM: LLM in Practice - 11; assistant_message: LLM in Practice - 12
def run_call(call) -&gt; str:
    args_model, fn = FUNCTIONS[call.function.name]
    args = args_model.model_validate_json(call.function.arguments)
    return json.dumps(fn(**args.model_dump()), ensure_ascii=False)
<span></span>
messages = [{"role": "system", "content": SYSTEM},
            {"role": "user", "content": "Hai đơn A1234 và B7781 của tôi sao rồi?"}]
r = client.chat.completions.create(model=MODEL, temperature=0, tools=TOOLS, messages=messages)
msg = r.choices[0].message
messages.append(assistant_message(msg))
<span></span>
for call in msg.tool_calls:
    result = run_call(call)
    print(f"{call.function.name}({call.function.arguments}) -&gt; {result[:60]}")
    messages.append({"role": "tool", "tool_call_id": call.id, "content": result})
<span></span>
r = client.chat.completions.create(model=MODEL, temperature=0, tools=TOOLS, messages=messages)
print(r.choices[0].message.content)</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>get_order({"order_id":"A1234"}) -&gt; {"order_id": "A1234", "status": "shipped", "carrier": "GHN
get_order({"order_id":"B7781"}) -&gt; {"order_id": "B7781", "status": "delivered", "delivered_o
Đơn A1234 (Áo thun size M) đang được giao qua GHN, dự kiến đến ngày 16/12/2026. Đơn B7781 (Nồi chiên không dầu 5L) đã được giao ngày 10/12/2026.</code></pre>
<ul>
  <li><code>args.model_dump()</code> is a Pydantic method that turns the checked object back into a plain dict, and <code>fn(**...)</code> passes them as named arguments.</li>
  <li>The calls in one reply do not depend on each other, so you may run them in any order, or at the same time (LLM in Practice - 14 uses threads for timeouts).</li>
  <li>If one call needs the result of another ("add up the totals of both orders"), the model cannot ask for both at once. It asks for the orders, reads them, then asks for <code>calculate</code> in a <strong>second round</strong>. Handling any number of rounds is the agent loop (Agents - 3).</li>
</ul>
<p>Small local models sometimes make the calls one per reply instead of all at once. That is fine; the loop in Agents - 3 handles both.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. tool_choice: let it choose, force, or forbid</h2>
<p>By default the model decides whether to call a tool. The <code>tool_choice</code> parameter changes that for one request:</p>
<table>
  <thead><tr><th>Value</th><th>Meaning</th><th>Use it when</th></tr></thead>
  <tbody>
    <tr><td><code>"auto"</code> (default)</td><td>the model chooses: text or tool calls</td><td>almost always</td></tr>
    <tr><td><code>"none"</code></td><td>no tool calls in this reply</td><td>you want the final text now, for example after the step limit (Agents - 4)</td></tr>
    <tr><td><code>"required"</code></td><td>at least one tool call</td><td>a step that must look something up</td></tr>
    <tr><td><code>{"type": "function", "function": {"name": "get_order"}}</code></td><td>exactly this tool</td><td>a fixed step in a workflow (Agents - 2)</td></tr>
  </tbody>
</table>
<pre class="output" data-lang="python"><code>r = client.chat.completions.create(
    model=MODEL, temperature=0, tools=TOOLS, tool_choice="none",
    messages=[{"role": "system", "content": SYSTEM},
              {"role": "user", "content": "Đơn A1234 của tôi tới đâu rồi?"}])
print(r.choices[0].finish_reason, "|", r.choices[0].message.content)</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>stop | Bạn vui lòng chờ một chút, tôi sẽ kiểm tra đơn hàng A1234 cho bạn.</code></pre>
<p class="note"><strong>Check your server.</strong> OpenAI supports all four values. Local servers may support only some of them, or ignore the field. Test it once on your setup, as above: if a forced tool is not called, enforce the rule in your own code instead.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>tools=[...]</code>, <code>message.tool_calls</code>, <code>call.id</code>, <code>call.function.name</code>, <code>call.function.arguments</code> (LLM in Practice - 11).</li>
  <li><code>assistant_message(msg)</code> and the <code>tool</code> message with <code>tool_call_id</code> (LLM in Practice - 12).</li>
  <li><code>Literal[...]</code>: a field with a fixed set of values, an enum in the schema (LLM in Practice - 7).</li>
  <li><code>model.model_dump()</code>: a checked Pydantic object as a plain dict (section 2).</li>
  <li><code>tool_choice</code>: <code>"auto"</code>, <code>"none"</code>, <code>"required"</code> or one named tool (section 3).</li>
</ul>
</div>
<ol>
  <li>Ask "Tổng tiền hai đơn A1234 và B7781 là bao nhiêu?" Print the tool calls of the first reply. Does the model ask for <code>calculate</code> too early, with made-up numbers?</li>
  <li>Try each <code>tool_choice</code> value on one question. Which ones does your server respect?</li>
  <li>Add a third tool, <code>get_refund_policy()</code> with no parameters, that returns a short policy text. Ask a question that needs the policy and an order at the same time.</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 3</summary>
  <div class="demo"><p>A tool with no parameters still needs a schema: a Pydantic class with no fields (<code>class NoArgs(BaseModel): pass</code>) gives <code>{"type": "object", "properties": {}}</code>.</p></div>
</details>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Map tool names to functions with a dict; only what is in the dict can run.</li>
  <li>One reply can hold several tool calls: add one <code>tool</code> message per call, each with its own id.</li>
  <li>Calls that depend on each other need several rounds; that is the agent loop.</li>
  <li><code>tool_choice</code> lets the model choose (<code>auto</code>), forbids tools (<code>none</code>) or forces them; check what your server supports.</li>
</ul>
</section>
