---
title: "One Tool Call, Step by Step"
description: "The full round trip of a tool call: the model asks, your code runs the function, the result goes back as a tool message with tool_call_id, and the model writes the final answer."
date: 2026-12-14
topic: "LLM in Practice"
num: 12
tags:
  - "LLM in Practice"
  - "Tools"
readingTime: 12
intro: "In the last lesson the model asked for <code>get_order(\"A1234\")</code> and stopped. Now you finish the job: run the function, send the result back in the right format, and let the model write the answer. These five steps are the heart of every agent you will build."
objectives:
  - "Run the five steps of a tool call in plain Python."
  - "Add the assistant's tool request and a tool message with the right tool_call_id."
  - "Read the full message list of a tool call."
quiz:
  - question: "What must come right before the tool message in the messages list?"
    options:
      - "The assistant message that contains the matching tool_calls"
      - "A new system message"
      - "Another user message"
      - "Nothing; the tool message can go anywhere"
    answer: 0
    explanation: "The API checks that each tool message answers a tool call made in the assistant message before it. Without it, the server rejects the request or the model gets confused."
  - question: "What is tool_call_id for?"
    options:
      - "It tells the model which request this result belongs to"
      - "It is the order id"
      - "It sets the timeout"
      - "It chooses the model"
    answer: 0
    explanation: "One answer can hold several tool calls. tool_call_id links each result to its request."
  - question: "What type must the content of a tool message be?"
    options:
      - "A string; turn dicts into text with json.dumps"
      - "A Python dict"
      - "A Pydantic object"
      - "A number"
    answer: 0
    explanation: "Messages carry text. Serialize the result, for example with json.dumps(result, ensure_ascii=False) to keep Vietnamese readable."
  - question: "How many model calls does one simple tool use take?"
    options:
      - "One"
      - "Two: one to get the request, one to get the final answer"
      - "Three"
      - "It depends on the temperature"
    answer: 1
    explanation: "The first call ends with tool_calls. After you add the result, a second call gives the final answer."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. The five steps</h2>
<figure class="figure">
  <svg id="tc" viewBox="0 0 640 170" role="img" aria-labelledby="tc-title">
    <title id="tc-title">Five steps of a tool call: 1, your code sends messages and tools; 2, the model replies with tool_calls; 3, your code runs the function; 4, your code adds the result as a tool message; 5, the model writes the final answer.</title>
    <style>
      #tc .code { fill: var(--panel); stroke: var(--muted); }
      #tc .model { fill: var(--accent-soft); stroke: var(--accent); }
      #tc .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #tc .s { font: 11px sans-serif; fill: var(--muted); text-anchor: middle; }
      #tc .h { font: 700 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #tc .line { stroke: var(--muted); fill: none; marker-end: url(#tc-arrow); }
    </style>
    <defs><marker id="tc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--muted)" /></marker></defs>
    <rect class="code" x="4" y="40" width="112" height="70" rx="6" /><text class="h" x="60" y="62">1. Your code</text><text class="t" x="60" y="80">messages</text><text class="t" x="60" y="96">+ tools</text>
    <rect class="model" x="135" y="40" width="112" height="70" rx="6" /><text class="h" x="191" y="62">2. Model</text><text class="t" x="191" y="80">tool_calls:</text><text class="t" x="191" y="96">get_order(A1234)</text>
    <rect class="code" x="266" y="40" width="112" height="70" rx="6" /><text class="h" x="322" y="62">3. Your code</text><text class="t" x="322" y="80">runs</text><text class="t" x="322" y="96">get_order()</text>
    <rect class="code" x="397" y="40" width="112" height="70" rx="6" /><text class="h" x="453" y="62">4. Your code</text><text class="t" x="453" y="80">adds a "tool"</text><text class="t" x="453" y="96">message</text>
    <rect class="model" x="528" y="40" width="108" height="70" rx="6" /><text class="h" x="582" y="62">5. Model</text><text class="t" x="582" y="80">final answer</text><text class="t" x="582" y="96">in text</text>
    <path class="line" d="M116 75 H133" /><path class="line" d="M247 75 H264" /><path class="line" d="M378 75 H395" /><path class="line" d="M509 75 H526" />
    <text class="s" x="191" y="132">model call 1</text><text class="s" x="582" y="132">model call 2</text>
    <text class="s" x="387" y="156">Blue boxes are the model; grey boxes are your code, which runs the tool.</text>
  </svg>
  <figcaption>Figure 1. One tool call takes two model calls. In between, your code runs the function.</figcaption>
</figure>
<p>Steps 1 and 2 are what you did in LLM in Practice - 11. This lesson adds steps 3, 4 and 5.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. A fake order database</h2>
<p>Real tools call databases and web APIs. For learning, a <strong>stub</strong> is better: a function that returns fixed data, so you can test without a real system.</p>
<pre class="output" data-lang="python"><code>ORDERS = {
    "A1234": {"status": "shipped", "carrier": "GHN", "eta": "2026-12-16",
              "items": ["Áo thun size M"], "total_vnd": 199000},
    "B7781": {"status": "delivered", "delivered_on": "2026-12-10",
              "items": ["Nồi chiên không dầu 5L"], "total_vnd": 1290000},
}
<span></span>
def get_order(order_id: str) -&gt; dict:
    order = ORDERS.get(order_id)
    if order is None:
        return {"error": f"No order with id {order_id}"}
    return {"order_id": order_id, **order}</code></pre>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. The full round trip in code</h2>
<pre class="output" data-lang="python"><code>import json
<span></span>
# client, MODEL, SYSTEM, GetOrderArgs and GET_ORDER are from LLM in Practice - 11
def assistant_message(msg) -&gt; dict:
    """Turn the model's reply into a dict we can send back, tool calls included."""
    return {"role": "assistant", "content": msg.content or "",
            "tool_calls": [{"id": c.id, "type": "function",
                            "function": {"name": c.function.name,
                                         "arguments": c.function.arguments}}
                           for c in msg.tool_calls]}
<span></span>
messages = [{"role": "system", "content": SYSTEM},
            {"role": "user", "content": "Đơn A1234 của tôi tới đâu rồi?"}]
<span></span>
# Steps 1-2: the model asks for a tool
r = client.chat.completions.create(model=MODEL, temperature=0, tools=[GET_ORDER], messages=messages)
msg = r.choices[0].message
messages.append(assistant_message(msg))
<span></span>
# Steps 3-4: run each requested tool, add its result as a "tool" message
for call in msg.tool_calls:
    args = GetOrderArgs.model_validate_json(call.function.arguments)
    result = get_order(args.order_id)
    messages.append({"role": "tool", "tool_call_id": call.id,
                     "content": json.dumps(result, ensure_ascii=False)})
<span></span>
# Step 5: the model writes the final answer
r = client.chat.completions.create(model=MODEL, temperature=0, tools=[GET_ORDER], messages=messages)
print(r.choices[0].message.content)</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>Đơn hàng A1234 của bạn (Áo thun size M) đã được gửi đi qua GHN và dự kiến sẽ đến vào ngày 16/12/2026.</code></pre>
<p>Three details matter:</p>
<ul>
  <li><strong>Add the assistant message first.</strong> The tool message answers a request, so the request must be in the history right before it. Leave it out, and the server rejects the call or the model is confused.</li>
  <li><strong><code>tool_call_id</code></strong> links the result to its request. One reply can hold several requests (next lesson); the ids keep them apart.</li>
  <li><strong>The content is text.</strong> Use <code>json.dumps(result, ensure_ascii=False)</code>: the flag keeps Vietnamese letters as they are instead of <code>á</code> codes, which are harder for the model to read and use more tokens.</li>
</ul>
<p>Keep passing <code>tools=</code> in the second call: the model may want another tool. The model has no memory between calls (LLM Basics - 4), so each call must carry the full history and the tools.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. What the model saw</h2>
<p>Print <code>messages</code> after the run, to see the whole conversation as the model saw it in the second call:</p>
<pre class="output" data-lang="python"><code>for m in messages:
    print(f"{m['role']:9} | {m.get('content') or ''}{' ' + str(m['tool_calls']) if m.get('tool_calls') else ''}"[:110])</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>system    | You are the support assistant of a Vietnamese online shop. Use tools for order data.
user      | Đơn A1234 của tôi tới đâu rồi?
assistant |  [{'id': 'call_k3x9q2mf', 'type': 'function', 'function': {'name': 'get_order', 'arguments': '{"or
tool      | {"order_id": "A1234", "status": "shipped", "carrier": "GHN", "eta": "2026-12-16", "items": ["Áo th</code></pre>
<p>This list is the agent's memory. Every tool request and every result stays in it, so it grows with each step and costs tokens on every call (LLM Basics - 4). In Part D you learn to keep it short.</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>tools=[...]</code>, <code>message.tool_calls</code>, <code>call.id</code>, <code>call.function.name</code>, <code>call.function.arguments</code> (LLM in Practice - 11).</li>
  <li><code>Model.model_validate_json(text)</code>: parse and check JSON with a Pydantic class (LLM in Practice - 7).</li>
  <li><code>{"role": "tool", "tool_call_id": ..., "content": ...}</code>: a tool result (section 3).</li>
  <li><code>json.dumps(obj, ensure_ascii=False)</code>: a dict as readable JSON text (section 3).</li>
  <li><code>assistant_message(msg)</code>: the model's reply as a dict, tool calls included (section 3).</li>
</ul>
</div>
<ol>
  <li>Put the round trip in a function <code>answer(question) -&gt; str</code>. If the first reply has no tool calls, return its text at once.</li>
  <li>Ask about order <code>C0000</code>, which does not exist. What does the model tell the customer? Is it honest, or does it invent a status?</li>
  <li>Remove the line that adds the assistant message, and run again. What error or strange answer do you get?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 1</summary>
  <div class="demo"><p>Check <code>if not msg.tool_calls: return msg.content</code> right after the first call. You build this into a full loop in Agents - 3.</p></div>
</details>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p>The stub returns <code>{"error": ...}</code>. If the model invents a status anyway, add a rule to <code>SYSTEM</code>: "Only state facts that come from a tool result."</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>One tool use = two model calls, with your code running the function in between.</li>
  <li>After the model's request, add the assistant message (with its <code>tool_calls</code>), then one <code>tool</code> message per call with the matching <code>tool_call_id</code>.</li>
  <li>Tool results are text: <code>json.dumps(result, ensure_ascii=False)</code>.</li>
  <li>The message list is the agent's memory, and it grows with every step.</li>
</ul>
</section>
