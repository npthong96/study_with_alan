---
title: "Stop Conditions: Step Limit, Token Budget and No-Progress Checks"
description: "Make the agent loop stop safely: a step limit with a graceful last answer, a token budget from usage, detection of repeated calls, and a clear stop reason for every run."
date: 2026-12-14
topic: "Agents"
num: 4
tags:
  - "Agents"
readingTime: 10
intro: "A loop that a model controls must have brakes that your code controls. In this lesson you add four: a <strong>step limit</strong> that still gives the user an answer, a <strong>token budget</strong>, a <strong>no-progress check</strong> that catches the same call repeated, and a check for answers cut off by <code>max_tokens</code>. Every run now ends with a clear <strong>stop reason</strong>."
objectives:
  - "Add a step limit that ends with a final answer, using tool_choice=\"none\"."
  - "Track tokens with usage.total_tokens and stop at a budget."
  - "Detect repeated identical tool calls and stop or warn."
  - "Return a stop reason with every run."
quiz:
  - question: "The agent reaches its step limit. What is the most useful thing to do?"
    options:
      - "Crash with an exception"
      - "Make one last call with tool_choice=\"none\" so the model answers with what it has"
      - "Start again from step 1"
      - "Return an empty string"
    answer: 1
    explanation: "One final call with tools turned off gives the user a best-effort answer (for example, what was found and what failed) instead of nothing."
  - question: "Where does the token count for the budget come from?"
    options:
      - "From r.usage.total_tokens of every model call, added up"
      - "From counting words in the answer"
      - "From ollama ps"
      - "The model reports it in the text"
    answer: 0
    explanation: "Each response has usage. Adding total_tokens over all calls of a run gives its token cost (LLM Basics - 14)."
  - question: "The agent calls get_exchange_rate with the same arguments three times and gets the same error. What does a no-progress check do?"
    options:
      - "Nothing; it only counts steps"
      - "It notices the repeated identical call and stops the run (or tells the model to change course)"
      - "It raises the temperature"
      - "It deletes the tool"
    answer: 1
    explanation: "The same call with the same arguments rarely gives a new result. Catching it saves steps and money."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. Four ways a run goes wrong</h2>
<table>
  <thead><tr><th>Problem</th><th>What you see</th><th>The brake</th></tr></thead>
  <tbody>
    <tr><td>Too many steps</td><td>the model keeps calling tools</td><td>step limit, then a final answer without tools</td></tr>
    <tr><td>Too expensive</td><td>long tool results, many steps, a growing history</td><td>token budget per run</td></tr>
    <tr><td>Going in circles</td><td>the same call with the same arguments again and again</td><td>no-progress check</td></tr>
    <tr><td>Cut-off answer</td><td><code>finish_reason == "length"</code> (LLM Basics - 6)</td><td>stop and report; raise <code>max_tokens</code> if it happens often</td></tr>
  </tbody>
</table>
<p>The rule: <strong>every run ends with a stop reason</strong>, such as <code>"answer"</code>, <code>"max_steps"</code>, <code>"budget"</code>, <code>"no_progress"</code> or <code>"length"</code>. Then you can count them over many runs, and you know at once what went wrong in a bad one.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. The loop with brakes</h2>
<pre class="output" data-lang="python"><code># agent-lab/agent.py (version 2)
import json
from llm import client, MODEL
from tools import SPECS, run_tool
# AGENT_SYSTEM and assistant_message: Agents - 3
<span></span>
def run_agent(task: str, max_steps: int = 5, token_budget: int = 8000) -&gt; dict:
    messages = [{"role": "system", "content": AGENT_SYSTEM},
                {"role": "user", "content": task}]
    tokens, seen = 0, set()
<span></span>
    def call_model(**extra):
        nonlocal tokens
        r = client.chat.completions.create(model=MODEL, temperature=0, messages=messages, **extra)
        tokens += r.usage.total_tokens
        return r.choices[0]
<span></span>
    def finish(reason: str) -&gt; dict:
        # one last call without tools, so the user still gets an answer
        messages.append({"role": "user", "content":
                         f"Stop now ({reason}). Answer with what you have, and say what is missing."})
        answer = call_model(tools=SPECS, tool_choice="none").message.content
        return {"answer": answer, "stop": reason, "steps": step, "tokens": tokens}
<span></span>
    for step in range(1, max_steps + 1):
        choice = call_model(tools=SPECS)
        msg = choice.message
        if choice.finish_reason == "length":
            return {"answer": msg.content, "stop": "length", "steps": step, "tokens": tokens}
        if not msg.tool_calls:
            return {"answer": msg.content, "stop": "answer", "steps": step, "tokens": tokens}
        messages.append(assistant_message(msg))
        repeated = False
        for call in msg.tool_calls:
            key = (call.function.name, json.dumps(json.loads(call.function.arguments or "{}"), sort_keys=True))
            repeated = repeated or key in seen
            seen.add(key)
            result = run_tool(call.function.name, call.function.arguments)
            print(f"step {step}: {call.function.name} {call.function.arguments} -&gt; {result[:60]}")
            messages.append({"role": "tool", "tool_call_id": call.id, "content": result})
        if repeated:
            return finish("no_progress")
        if tokens &gt; token_budget:
            return finish("budget")
    return finish("max_steps")</code></pre>
<ul>
  <li><strong><code>r.usage.total_tokens</code></strong> = prompt + answer tokens of one call (Setup - Ollama). Added up over the run, it is the run's token cost. The budget is checked after each step, so one run can go a little over it.</li>
  <li><strong><code>seen</code></strong> holds every (tool, arguments) pair. <code>json.loads</code> then <code>json.dumps(..., sort_keys=True)</code> writes the arguments in one fixed form, so <code>{"a":1,"b":2}</code> and <code>{"b": 2, "a": 1}</code> count as the same call. (If the arguments are not valid JSON, <code>json.loads</code> raises; in your own version, catch that and use the raw string as the key.)</li>
  <li><strong><code>finish()</code></strong> adds one more instruction and calls the model with <code>tool_choice="none"</code> (LLM in Practice - 13), so the user gets a real answer instead of an error. If your server ignores <code>tool_choice</code>, call without <code>tools=</code> instead.</li>
  <li>The answer stays a <code>dict</code>: answer, stop reason, steps and tokens. You will log all four in the next lesson.</li>
</ul>
<p class="note">One repeat is allowed in many real agents (a retry after an error is reasonable). A stricter or looser rule is fine; what matters is that the rule is in your code, not in the model's judgment.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. See the brakes work</h2>
<p>Make the rate service fail every time (change <code>0.33</code> to <code>1.0</code> in <code>get_exchange_rate</code>), then run:</p>
<pre class="output" data-lang="python"><code>result = run_agent("250 USD là bao nhiêu tiền Việt?")
print(result)</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>step 1: get_exchange_rate {"currency":"USD"} -&gt; ERROR: get_exchange_rate failed: ConnectionError: rate servi
step 2: get_exchange_rate {"currency":"USD"} -&gt; ERROR: get_exchange_rate failed: ConnectionError: rate servi
{'answer': 'Xin lỗi, hiện tại dịch vụ tỷ giá đang gặp sự cố nên tôi chưa đổi được 250 USD sang tiền Việt. Bạn vui lòng thử lại sau ít phút nhé.', 'stop': 'no_progress', 'steps': 2, 'tokens': 2187}</code></pre>
<p>Without the no-progress check, the model would have spent all five steps on the same failing call. Now it stops after the repeat, and the user still gets an honest answer. <code>'stop': 'no_progress'</code> tells you, without reading the conversation, what happened.</p>
</section>
<section class="chapter" id="section-4" data-level="nice">
<h2>4. Choosing the limits</h2>
<ul>
  <li><strong>Steps:</strong> run your test tasks, look at how many steps good runs need, and set the limit a little above the largest (for these tools, 5 is plenty).</li>
  <li><strong>Tokens:</strong> the same: measure normal runs, then set the budget at about two to three times the usual cost. With a paid API, turn the budget into money with the prices (LLM Basics - 14).</li>
  <li><strong>Time:</strong> for live chat, also stop after a number of seconds. Measure with <code>time.perf_counter()</code> like in LLM Basics - 4.</li>
</ul>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>r.usage.total_tokens</code>: input + output tokens of one call (Setup - Ollama).</li>
  <li><code>choice.finish_reason</code>: <code>"stop"</code>, <code>"length"</code> or <code>"tool_calls"</code> (LLM Basics - 6, LLM in Practice - 11).</li>
  <li><code>tool_choice="none"</code>: no tool calls in this reply (LLM in Practice - 13).</li>
  <li><code>json.loads</code> / <code>json.dumps(..., sort_keys=True)</code>: parse JSON, then write it in one fixed key order (section 2).</li>
  <li><code>run_agent(task, max_steps, token_budget)</code>: the loop from section 2.</li>
</ul>
</div>
<ol>
  <li>Set <code>token_budget=500</code> and run the Tết question. What stop reason and answer do you get?</li>
  <li>Run ten tasks and print a small table: task, stop reason, steps, tokens. Which task is the most expensive, and why?</li>
  <li>Change the no-progress rule so that one repeat is allowed but a second repeat stops the run. Test it with the always-failing rate service.</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 3</summary>
  <div class="demo"><p>Use a dict of counts instead of a set: <code>counts[key] = counts.get(key, 0) + 1</code>, and stop when a count reaches 3.</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Your code, not the model, decides when a run must stop.</li>
  <li>Four brakes: step limit, token budget, no-progress check, cut-off check.</li>
  <li>When a brake stops the run, make one last call with <code>tool_choice="none"</code> so the user still gets an answer.</li>
  <li>Return a stop reason, steps and tokens with every run.</li>
</ul>
</section>
