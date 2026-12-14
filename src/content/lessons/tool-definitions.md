---
title: "Defining a Tool: Name, Description and Parameters"
description: "What tool calling is, how a tool is described to the model with a name, a description and a JSON schema, how to build that schema from a Pydantic class, and what the model sends back."
date: 2026-12-14
topic: "LLM in Practice"
num: 11
tags:
  - "LLM in Practice"
  - "Tools"
readingTime: 12
intro: "A model can only write text. It cannot look up an order, read a calendar or do exact arithmetic. <strong>Tool calling</strong> fixes this: you describe some functions to the model, and when it needs one, it writes a small, structured request to call it. Your code runs the function. In this lesson you learn how to describe a tool, and you see the model's first tool request."
objectives:
  - "Explain what tool calling is and who runs the tool."
  - "Describe a tool with a name, a description and a JSON schema for its parameters."
  - "Build the parameters from a Pydantic class and pass tools to the API."
  - "Read tool_calls and finish_reason in the response."
quiz:
  - question: "Who runs the function when a model \"calls a tool\"?"
    options:
      - "The model runs it inside the server"
      - "Your code: the model only writes the name and the arguments"
      - "Ollama runs it"
      - "OpenAI runs it in the cloud"
    answer: 1
    explanation: "The model only writes a request: which tool and which arguments, as JSON. Your program decides whether to run it, runs it, and sends the result back."
  - question: "Which part of a tool definition does the model use most to decide WHEN to call it?"
    options:
      - "The description"
      - "The Python function body"
      - "The type of the return value"
      - "The order of the tools in the list"
    answer: 0
    explanation: "The model never sees your code. It only sees the name, the description and the parameter schema, so the description must say what the tool does and when to use it."
  - question: "What is in message.tool_calls[0].function.arguments?"
    options:
      - "A Python dict"
      - "A JSON string, which your code must parse and check"
      - "The result of the tool"
      - "The tool's description"
    answer: 1
    explanation: "arguments is a string of JSON. Parse and validate it, for example with a Pydantic model, before you use it."
  - question: "The response has finish_reason \"tool_calls\" and content is empty. What does it mean?"
    options:
      - "The model failed"
      - "The model wants your code to run one or more tools before it answers"
      - "The answer was too long"
      - "The tools list was invalid"
    answer: 1
    explanation: "The model stopped to ask for tools. It will write its answer after it gets the results (next lesson)."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. The model writes a request, your code acts</h2>
<p>Ask a model "Where is my order A1234?" and it can only guess: it has never seen your shop's database. With <strong>tool calling</strong> (also called <em>function calling</em>), you tell the model "there is a function <code>get_order(order_id)</code>". Now, instead of guessing, it writes a request like this:</p>
<pre class="output" data-lang="json"><code>{"name": "get_order", "arguments": "{\"order_id\": \"A1234\"}"}</code></pre>
<p>The model does <strong>not</strong> run anything. Your code reads the request, decides whether to run it, runs the function, and sends the result back (next lesson). This is the key idea of every agent: the model decides <em>what</em> to do; your code does it and stays in control.</p>
<p>You already know the hard part. The arguments are structured output (LLM in Practice - 6): JSON that must match a schema. A tool definition is just a JSON schema with a name and a description around it.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. What a tool definition looks like</h2>
<p>The OpenAI API takes a list of tools in the <code>tools</code> parameter. Ollama's OpenAI-compatible API takes the same format. Each tool looks like this:</p>
<pre class="output" data-lang="json"><code>{
  "type": "function",
  "function": {
    "name": "get_order",
    "description": "Look up one order of the shop by its id. Use it when the customer asks about an order's status, items or total.",
    "parameters": {
      "type": "object",
      "properties": {
        "order_id": {"type": "string", "description": "Order id like A1234: one capital letter and 4 digits"}
      },
      "required": ["order_id"]
    }
  }
}</code></pre>
<table>
  <thead><tr><th>Field</th><th>What it is for</th></tr></thead>
  <tbody>
    <tr><td><code>name</code></td><td>The id the model writes in its request. Letters, digits and <code>_</code>; a verb and a noun is clearest.</td></tr>
    <tr><td><code>description</code></td><td>What the tool does and <strong>when to use it</strong>. The model reads only this, never your code.</td></tr>
    <tr><td><code>parameters</code></td><td>A JSON schema for the arguments, exactly like the schemas in LLM in Practice - 6. Field descriptions help the model fill them in.</td></tr>
  </tbody>
</table>
<p>The tools are added to the prompt as text by the chat template, so every tool costs input tokens on every call (LLM Basics - 14). Keep the list short.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Build the parameters from a Pydantic class</h2>
<p>Writing JSON schemas by hand is slow and easy to get wrong. You already make them from Pydantic classes with <code>model_json_schema()</code> (LLM in Practice - 6 and 7). A small helper wraps the schema in the tool format:</p>
<pre class="output" data-lang="python"><code>from pydantic import BaseModel, Field
<span></span>
def tool_from_model(name: str, description: str, args_model: type[BaseModel]) -&gt; dict:
    return {"type": "function",
            "function": {"name": name, "description": description,
                         "parameters": args_model.model_json_schema()}}
<span></span>
class GetOrderArgs(BaseModel):
    order_id: str = Field(description="Order id like A1234: one capital letter and 4 digits")
<span></span>
GET_ORDER = tool_from_model(
    "get_order",
    "Look up one order of the shop by its id. Use it when the customer asks about "
    "an order's status, items or total.",
    GetOrderArgs)</code></pre>
<p>The same class checks the arguments later: <code>GetOrderArgs.model_validate_json(arguments)</code>. One class, used twice: to describe the tool to the model and to check what the model sends.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. The first tool request</h2>
<p>Pass the list with <code>tools=</code>. We use <code>qwen2.5:7b</code>, which was trained for tool calling (in Ollama, a model supports tools if its page has the <em>tools</em> tag).</p>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
MODEL = "qwen2.5:7b"
SYSTEM = "You are the support assistant of a Vietnamese online shop. Use tools for order data."
<span></span>
for question in ["Đơn A1234 của tôi tới đâu rồi?", "Shop mở cửa mấy giờ?"]:
    r = client.chat.completions.create(
        model=MODEL, temperature=0, tools=[GET_ORDER],
        messages=[{"role": "system", "content": SYSTEM},
                  {"role": "user", "content": question}])
    choice = r.choices[0]
    print("finish_reason:", choice.finish_reason)
    print("content      :", repr(choice.message.content))
    for call in choice.message.tool_calls or []:
        print("tool call    :", call.id, call.function.name, call.function.arguments)
    print()</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>finish_reason: tool_calls
content      : ''
tool call    : call_k3x9q2mf get_order {"order_id":"A1234"}
<span></span>
finish_reason: stop
content      : 'Xin lỗi, tôi không có thông tin về giờ mở cửa của shop. Bạn vui lòng xem trên trang web của shop nhé.'</code></pre>
<p>Two different answers:</p>
<ul>
  <li><strong>The order question:</strong> no text, but one entry in <code>message.tool_calls</code>, and <code>finish_reason</code> is <code>"tool_calls"</code>. The model stopped to ask for data. Each call has an <code>id</code> (you need it in the next lesson), a <code>function.name</code> and <code>function.arguments</code>.</li>
  <li><strong>The opening hours question:</strong> no tool fits, so the model answers in text, as usual. <code>tool_calls</code> is <code>None</code>; that is why the loop uses <code>or []</code>.</li>
</ul>
<p class="note"><strong><code>arguments</code> is a string, not a dict.</strong> It is JSON written by the model, so it can be invalid or have wrong values, like any structured output. Always parse and check it (LLM in Practice - 14 shows how to handle bad arguments).</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>BaseModel</code>, <code>Field(description=...)</code>, <code>model_json_schema()</code>: a class and its JSON schema (LLM in Practice - 6, 7).</li>
  <li><code>tools=[...]</code>: the tool definitions you pass to <code>chat.completions.create</code> (section 2).</li>
  <li><code>choice.message.tool_calls</code>: the model's requests, each with <code>id</code>, <code>function.name</code>, <code>function.arguments</code> (section 4).</li>
  <li><code>choice.finish_reason</code>: <code>"stop"</code>, <code>"length"</code> (LLM Basics - 6) or <code>"tool_calls"</code> (section 4).</li>
</ul>
</div>
<ol>
  <li>Print <code>GET_ORDER</code> with <code>json.dumps(GET_ORDER, indent=2)</code>. Find the extra <code>title</code> keys Pydantic adds. Do they matter?</li>
  <li>Write ten questions: five that need <code>get_order</code> and five that do not. For how many does the model make the right choice (tool or no tool)?</li>
  <li>Change the description to just <code>"Order tool."</code> and repeat exercise 2. What changes?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p>"Right choice" is <code>bool(choice.message.tool_calls)</code> compared with what you expected. Include tricky ones: an order question without an id ("Where is my order?"), and an id in a question that is not about the order ("A1234 is my lucky number").</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Tool calling: the model writes a request (tool name + JSON arguments); your code runs the tool.</li>
  <li>A tool = name + description + JSON schema for its parameters. The model sees only these, so the description must say when to use the tool.</li>
  <li>Build the schema from a Pydantic class; use the same class to check the arguments later.</li>
  <li>A tool request shows up as <code>message.tool_calls</code> with <code>finish_reason="tool_calls"</code>; <code>arguments</code> is a JSON string.</li>
</ul>
</section>
