---
title: "The Agent Loop in Plain Python"
description: "Write the complete agent loop in about 25 lines of Python: send the tools, read tool_calls, run them, send the results, and repeat until the model answers."
date: 2026-12-14
topic: "Agents"
num: 3
tags:
  - "Agents"
  - "Tools"
readingTime: 10
intro: "This is the lesson where it all comes together. With <code>chat()</code>-style calls, the tool registry and the round trip you already know, an agent is one <code>for</code> loop of about 25 lines. You write it, run it on two multi-step questions, and read every step it takes. No framework: when you use one later, you will know exactly what it does inside."
objectives:
  - "Write run_agent(): a loop of model call, tool runs and tool messages."
  - "Run the agent on multi-step questions and read its steps."
  - "Explain what the system prompt of an agent must say."
quiz:
  - question: "When does run_agent() return the model's answer?"
    options:
      - "After exactly two model calls"
      - "As soon as a reply has no tool_calls"
      - "When finish_reason is \"length\""
      - "After every tool call"
    answer: 1
    explanation: "A reply without tool calls is the model's final answer. As long as it asks for tools, the loop runs them and calls the model again."
  - question: "get_exchange_rate fails in step 1. What happens in the loop?"
    options:
      - "The program crashes"
      - "run_tool returns an ERROR text, the model reads it and may call the tool again or explain the problem"
      - "The loop skips to the final answer"
      - "The tool is removed"
    answer: 1
    explanation: "Errors are just tool results (LLM in Practice - 14). The model decides what to do next, inside the same loop."
  - question: "Why does the loop have max_steps even in this first version?"
    options:
      - "The API requires it"
      - "Without it, a model that keeps calling tools would run forever and cost money"
      - "It makes the model smarter"
      - "To use fewer tools"
    answer: 1
    explanation: "A loop controlled by a model must have a hard limit set by your code. The next lesson adds more stop rules."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. The loop in words</h2>
<ol>
  <li>Start the message list: system prompt + the user's task.</li>
  <li>Call the model with the list and the tools.</li>
  <li>If the reply has <strong>no tool calls</strong>, it is the final answer: return it.</li>
  <li>Otherwise add the reply to the list, run each tool call, and add one <code>tool</code> message per call.</li>
  <li>Go back to step 2, at most <code>max_steps</code> times.</li>
</ol>
<p>Steps 2 to 4 are exactly the round trip from LLM in Practice - 12. The loop only repeats them.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. The code</h2>
<pre class="output" data-lang="python"><code># agent-lab/agent.py
from llm import client, MODEL          # Practice - Lesson 4
from tools import SPECS, run_tool      # Practice - Lesson 6
<span></span>
AGENT_SYSTEM = """You are a helpful assistant for a Vietnamese online shop.
Use the tools for facts, numbers, dates and exchange rates. Never guess them.
If a step needs the result of an earlier step, call the tools one step at a time.
If a tool returns ERROR, read it and decide: fix the call, try once more, or tell the user.
When you have everything you need, answer briefly in the user's language."""
<span></span>
def assistant_message(msg) -&gt; dict:          # from LLM in Practice - 12
    return {"role": "assistant", "content": msg.content or "",
            "tool_calls": [{"id": c.id, "type": "function",
                            "function": {"name": c.function.name, "arguments": c.function.arguments}}
                           for c in msg.tool_calls]}
<span></span>
def run_agent(task: str, max_steps: int = 5) -&gt; str:
    messages = [{"role": "system", "content": AGENT_SYSTEM},
                {"role": "user", "content": task}]
    for step in range(1, max_steps + 1):
        r = client.chat.completions.create(
            model=MODEL, temperature=0, tools=SPECS, messages=messages)
        msg = r.choices[0].message
        if not msg.tool_calls:                       # no tool request: the final answer
            return msg.content
        messages.append(assistant_message(msg))
        for call in msg.tool_calls:
            result = run_tool(call.function.name, call.function.arguments)
            print(f"step {step}: {call.function.name} {call.function.arguments} -&gt; {result[:70]}")
            messages.append({"role": "tool", "tool_call_id": call.id, "content": result})
    return "Sorry, I could not finish this task in the allowed number of steps."</code></pre>
<p>That is a complete agent. Everything else in this unit makes it safer and easier to debug, but does not change this shape.</p>
<p>The system prompt does real work here. It says when to use tools ("never guess"), that dependent steps go one at a time, what to do with errors, and when to stop. Without the last line, some models keep calling tools "to be sure".</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Run it</h2>
<pre class="output" data-lang="python"><code>for task in ["Còn bao nhiêu tuần nữa đến Tết 2027 (6/2/2027)?",
             "250 USD là bao nhiêu tiền Việt?"]:
    print("TASK  :", task)
    print("ANSWER:", run_agent(task))
    print()</code></pre>
<p>Example output; yours will differ (today was 2026-12-14, and <code>get_exchange_rate</code> fails at random). Run the code and compare.</p>
<pre class="output" data-lang="text"><code>TASK  : Còn bao nhiêu tuần nữa đến Tết 2027 (6/2/2027)?
step 1: days_between {"start":"today","end":"2027-02-06"} -&gt; {"days": 54}
step 2: calculate {"a":54,"b":7,"op":"/"} -&gt; {"result": 7.714285714285714}
ANSWER: Còn khoảng 7,7 tuần (54 ngày) nữa là đến Tết 2027.
<span></span>
TASK  : 250 USD là bao nhiêu tiền Việt?
step 1: get_exchange_rate {"currency":"USD"} -&gt; ERROR: get_exchange_rate failed: ConnectionError: rate service unavail
step 2: get_exchange_rate {"currency":"USD"} -&gt; {"currency": "USD", "vnd_per_unit": 25400}
step 3: calculate {"a":250,"b":25400,"op":"*"} -&gt; {"result": 6350000.0}
ANSWER: 250 USD khoảng 6.350.000 đồng (theo tỷ giá 25.400 đồng/USD hôm nay).</code></pre>
<p>Read the second run. Nobody wrote code for "retry when the rate service fails": the model read the error, tried once more (as the system prompt allowed), then used the rate in a calculation. That is the power of the loop, and also its risk: the model decides, so you must limit and watch what it does. The next two lessons do that.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. What this first version does not handle</h2>
<ul>
  <li><strong>Endless or wasteful runs:</strong> the step limit is the only brake. A model that repeats the same failing call wastes all five steps. (Agents - 4)</li>
  <li><strong>Cost:</strong> the message list grows every step, and every call sends all of it (LLM in Practice - 12). Nothing counts the tokens yet. (Agents - 4)</li>
  <li><strong>Debugging:</strong> the <code>print()</code> lines disappear when the program ends. (Agents - 5)</li>
  <li><strong>Long tasks and safety</strong>: memory, permissions and sandboxes come in Part D.</li>
</ul>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>client</code>, <code>MODEL</code> from <code>agent-lab/llm.py</code> (Practice - Lesson 4).</li>
  <li><code>SPECS</code>, <code>run_tool(name, arguments)</code> from <code>agent-lab/tools.py</code> (Practice - Lesson 6).</li>
  <li><code>tools=</code>, <code>message.tool_calls</code>, <code>assistant_message(msg)</code>, tool messages with <code>tool_call_id</code> (LLM in Practice - 11, 12).</li>
  <li><code>run_agent(task, max_steps)</code>: the loop from section 2.</li>
</ul>
</div>
<ol>
  <li>Run <code>run_agent()</code> on five multi-step questions of your own. How many steps does each need? Are any answers wrong even though every tool worked?</li>
  <li>Remove the line "If a step needs the result of an earlier step…" from the system prompt. Does the model now call <code>calculate</code> with made-up numbers in step 1?</li>
  <li>Set <code>max_steps=1</code> and run the Tết question. What does the user get?</li>
  <li>Run the same five questions with <code>qwen2.5:1.5b</code>. Where does the small model fail: choosing tools, arguments, or the final answer?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 4</summary>
  <div class="demo"><p>Add a <code>model</code> parameter to <code>run_agent()</code> with <code>MODEL</code> as the default, and pass it to <code>client.chat.completions.create()</code>.</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>An agent is one loop: call the model with tools → if no tool calls, return the answer → else run the tools, add the results, repeat.</li>
  <li>Errors are tool results; the model handles them inside the loop.</li>
  <li>The system prompt tells the agent when to use tools, how to treat errors and when to stop.</li>
  <li>A hard step limit, set in your code, is required from the first version.</li>
</ul>
</section>
