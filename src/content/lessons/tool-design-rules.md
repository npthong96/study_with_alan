---
title: "Designing Tools That Models Use Well"
description: "Rules for tool names, descriptions, parameters and results that small and large models use correctly, and a small test that measures whether the model picks the right tool."
date: 2026-12-14
topic: "LLM in Practice"
num: 15
tags:
  - "LLM in Practice"
  - "Tools"
  - "Evaluation"
readingTime: 10
intro: "The model never sees your code. It only sees each tool's name, description and parameters, and later its results. So a tool is also a prompt, and the same rules apply: be clear, be short, and test it. In this lesson you learn six rules for tools that models use well, and you measure tool choice the way you measured prompts in LLM in Practice - 5."
objectives:
  - "Apply six rules for tool names, descriptions, parameters and results."
  - "Rewrite a vague tool so the model uses it correctly."
  - "Score tool choice on a small test set."
quiz:
  - question: "Two tools, search_orders and find_order, do almost the same thing. What is the problem?"
    options:
      - "None"
      - "The model cannot tell when to use which, so it picks one at random"
      - "The API rejects similar names"
      - "It uses fewer tokens"
    answer: 1
    explanation: "Overlapping tools confuse the model. Merge them, or say clearly in each description when to use it and when not to."
  - question: "A tool returns the full 200-field order record. What is better?"
    options:
      - "Return only the fields the model needs, with short keys"
      - "Return the record as an image"
      - "Return nothing"
      - "Return it twice to be sure"
    answer: 0
    explanation: "Every result goes into the context and costs tokens on every later call. Long results also hide the important fields."
  - question: "How do you know a tool description change helped?"
    options:
      - "The description is longer now"
      - "Score tool choice on a fixed set of questions before and after"
      - "The model answers faster"
      - "Ask the model if it likes the change"
    answer: 1
    explanation: "Like prompts, tools need a test: questions with the tool you expect, scored before and after the change."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. Six rules for good tools</h2>
<ol>
  <li><strong>Clear names: a verb and a noun.</strong> <code>get_order</code>, <code>calculate</code>, <code>convert_units</code>. Not <code>tool1</code>, <code>order</code> or <code>helper</code>.</li>
  <li><strong>The description says when to use it, and when not.</strong> "Look up one order by its id. Use it for status, items or total. Do not use it for refund rules; use get_refund_policy." The "when not" part stops the model from using the wrong tool.</li>
  <li><strong>Few parameters, with strict types.</strong> One to three is best. Use <code>Literal</code> for fixed choices and a description with an example for each field ("like A1234"). Every free-text parameter is a chance to get it wrong.</li>
  <li><strong>No overlapping tools.</strong> If two tools do almost the same thing, merge them. Keep the list short: below about 10 tools for a small local model, and tens at most for big cloud models.</li>
  <li><strong>Short results.</strong> Return only the fields the model needs. Each result stays in the context for the rest of the run (LLM in Practice - 12).</li>
  <li><strong>Errors that teach.</strong> Say what was wrong and how to fix it (LLM in Practice - 14).</li>
</ol>
<p>Plus one rule for your code, not for the model: <strong>do work in code, not in the model</strong>. If a step is fixed, such as "always convert the price to VND", do it inside the tool instead of asking the model to remember it.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Before and after</h2>
<p>A first version that breaks almost every rule:</p>
<pre class="output" data-lang="python"><code>class OrderArgs(BaseModel):
    q: str                       # no description
    mode: str = "full"           # free text: "full", "short", "status"?
    lang: str = "vi"
<span></span>
# description: "Order tool."  -&gt; the model cannot tell what q is, or when to call it</code></pre>
<p>The same tool, following the rules:</p>
<pre class="output" data-lang="python"><code>class GetOrderArgs(BaseModel):
    order_id: str = Field(pattern=r"^[A-Z]\d{4}$",
                          description="Order id like A1234: one capital letter and 4 digits")
<span></span>
def get_order(order_id: str) -&gt; dict:
    order = ORDERS.get(order_id)                       # the stub from LLM in Practice - 12
    if order is None:
        return {"error": f"No order {order_id}. Ask the customer to check the id."}
    keep = ["status", "eta", "delivered_on", "items", "total_vnd"]
    return {"order_id": order_id, **{k: order[k] for k in keep if k in order}}
<span></span>
GET_ORDER_DESC = ("Look up one order by its id. Use it when the customer asks about an "
                  "order's status, delivery date, items or total. Do not use it for refund "
                  "rules or for questions without an order id.")</code></pre>
<p>One parameter with a pattern and an example, a description with "when" and "when not", a short result, and a helpful error.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Test tool choice</h2>
<p>Write questions with the tool you expect: a tool name, or <code>None</code> when no tool should be called. Then score the <strong>first</strong> tool the model asks for, as in LLM in Practice - 5, but with a tool name instead of a label.</p>
<pre class="output" data-lang="python"><code># client, MODEL, SYSTEM: LLM in Practice - 11; SPECS: the registry from LLM in Practice - 14
CHOICE_TESTS = [
    ("Đơn A1234 giao chưa?", "get_order"),
    ("Đơn B7781 tổng bao nhiêu tiền?", "get_order"),
    ("Shop cho đổi trả trong bao nhiêu ngày?", "get_refund_policy"),
    ("12 x 45.000 là bao nhiêu?", "calculate"),
    ("Cảm ơn shop nhiều nha!", None),
    ("Đơn hàng của tôi đâu rồi?", None),        # no id: ask the customer first
]
<span></span>
def first_tool(question: str) -&gt; str | None:
    r = client.chat.completions.create(
        model=MODEL, temperature=0, tools=SPECS,
        messages=[{"role": "system", "content": SYSTEM}, {"role": "user", "content": question}])
    calls = r.choices[0].message.tool_calls
    return calls[0].function.name if calls else None
<span></span>
right = 0
for question, expected in CHOICE_TESTS:
    got = first_tool(question)
    right += got == expected
    print(f"{'ok  ' if got == expected else 'MISS'} expected {str(expected):18} got {str(got):18} | {question}")
print(f"tool choice: {right}/{len(CHOICE_TESTS)}")</code></pre>
<p>Example output, first with the vague descriptions and then with the rules applied; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>ok   expected get_order          got get_order          | Đơn A1234 giao chưa?
ok   expected get_order          got get_order          | Đơn B7781 tổng bao nhiêu tiền?
MISS expected get_refund_policy  got get_order          | Shop cho đổi trả trong bao nhiêu ngày?
MISS expected calculate          got None               | 12 x 45.000 là bao nhiêu?
ok   expected None               got None               | Cảm ơn shop nhiều nha!
MISS expected None               got get_order          | Đơn hàng của tôi đâu rồi?
tool choice: 3/6
<span></span>
... (after rewriting the descriptions)
tool choice: 6/6</code></pre>
<p>The misses tell you which description to fix: the refund question went to <code>get_order</code> (add "Do not use it for refund rules"), the model did the multiplication in its head (add "Use it for every calculation"), and it called <code>get_order</code> with no id (add "or for questions without an order id"). Check the <strong>arguments</strong> too: the right tool with a wrong id is still a failure.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>tools=SPECS</code>, <code>message.tool_calls</code>, <code>call.function.name</code>, <code>call.function.arguments</code> (LLM in Practice - 11).</li>
  <li><code>register(name, description, args_model, fn)</code> and <code>run_tool(name, arguments)</code> (LLM in Practice - 14).</li>
  <li><code>Field(description=..., pattern=...)</code> and <code>Literal[...]</code> for strict parameters (LLM in Practice - 7, 14).</li>
  <li>Scoring against a fixed test set, printing the misses (LLM in Practice - 5).</li>
</ul>
</div>
<ol>
  <li>Register <code>get_order</code>, <code>calculate</code> and a <code>get_refund_policy</code> tool with short, vague descriptions. Run <code>CHOICE_TESTS</code>. Then apply the six rules and run it again.</li>
  <li>Add four more test questions of your own, including one in English and one that needs two tools. What should "expected" be for the two-tool question?</li>
  <li>Extend the test to also check the arguments of <code>get_order</code>: is the id right?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 3</summary>
  <div class="demo"><p>Let the test item be <code>(question, expected_tool, expected_args)</code>, and compare <code>json.loads(calls[0].function.arguments)</code> with <code>expected_args</code>, a dict such as <code>{"order_id": "A1234"}</code>.</p></div>
</details>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>The model sees only a tool's name, description, parameters and results, so each tool is a prompt.</li>
  <li>Verb-noun names; descriptions with "when" and "when not"; few strict parameters; no overlaps; short results; errors that teach.</li>
  <li>Do fixed work in code, not in the model.</li>
  <li>Score tool choice (and arguments) on a fixed test set before and after every change.</li>
</ul>
</section>
