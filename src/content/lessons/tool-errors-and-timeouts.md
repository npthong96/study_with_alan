---
title: "Tool Errors and Timeouts: Tell the Model, Never Crash"
description: "Bad arguments, unknown tools, exceptions and slow tools: catch them all in one run_tool() function, return the error to the model as text, and stop slow tools with a timeout."
date: 2026-12-14
topic: "LLM in Practice"
num: 14
tags:
  - "LLM in Practice"
  - "Tools"
readingTime: 12
intro: "Tools fail: the model writes a wrong order id, a web API is down, a function takes a minute. If your program crashes, the customer gets nothing. The better way: catch the problem, <strong>send the error to the model as a tool result</strong>, and let it fix its call or explain the problem. In this lesson you write one <code>run_tool()</code> function that never crashes, with a timeout for slow tools."
objectives:
  - "List the four ways a tool call can fail."
  - "Write run_tool(): check arguments, run the tool, and turn every failure into an error message."
  - "Stop slow tools with a timeout from concurrent.futures."
  - "Write error messages that help the model fix its call."
quiz:
  - question: "The model calls get_order with order_id \"a1234\" and validation fails. What should your code do?"
    options:
      - "Raise the exception and stop the program"
      - "Send the error back as the tool result, so the model can try again with a fixed id"
      - "Silently change it to A1234 and never tell anyone"
      - "Remove the tool"
    answer: 1
    explanation: "The model can read the error and correct its call, just like the retry loop in LLM in Practice - 7. Crashing loses the whole conversation."
  - question: "Which error message helps the model most?"
    options:
      - "\"Error\""
      - "\"ValidationError at 0x7f3a\""
      - "\"order_id must look like A1234: one capital letter and 4 digits. You sent 'a1234'.\""
      - "An empty string"
    answer: 2
    explanation: "A good error says what was wrong and what a correct value looks like. The model uses it to fix the next call."
  - question: "future.result(timeout=5) raises TimeoutError. What happens to the tool's thread?"
    options:
      - "It is killed at once"
      - "It keeps running in the background; you just stop waiting for it"
      - "It restarts"
      - "The whole program stops"
    answer: 1
    explanation: "Python cannot kill a thread. The timeout only stops your code from waiting. To really stop work, the tool must run in a separate process (Part D)."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. Four ways a tool call fails</h2>
<table>
  <thead><tr><th>Failure</th><th>Example</th><th>What the model should learn</th></tr></thead>
  <tbody>
    <tr><td>Unknown tool</td><td>the model calls <code>check_order</code>, which does not exist</td><td>the list of real tool names</td></tr>
    <tr><td>Bad arguments</td><td>invalid JSON, a missing field, <code>"a1234"</code> instead of <code>"A1234"</code></td><td>what a correct argument looks like</td></tr>
    <tr><td>The tool raises an exception</td><td>division by zero, the database is down</td><td>what went wrong, and whether trying again can help</td></tr>
    <tr><td>The tool is too slow</td><td>a web API that does not answer</td><td>that it timed out, so it can try another way or tell the user</td></tr>
  </tbody>
</table>
<p>The rule for all four: <strong>never crash; return a short error text as the tool result.</strong> It is the same idea as the retry loop in LLM in Practice - 7, where the validation error went back to the model. Here the model can fix its call, choose another tool, or tell the customer honestly.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. A tool registry with run_tool()</h2>
<p>We turn the <code>FUNCTIONS</code> dict from LLM in Practice - 13 into a small <strong>registry</strong>: one place that keeps, for every tool, its schema for the model, its argument class and its function. Then one function, <code>run_tool()</code>, runs any tool safely.</p>
<pre class="output" data-lang="python"><code>import json
from concurrent.futures import ThreadPoolExecutor, TimeoutError
from pydantic import BaseModel, ValidationError
<span></span>
REGISTRY: dict = {}      # name -&gt; (argument class, function)
SPECS: list[dict] = []   # tool definitions to send with tools=
POOL = ThreadPoolExecutor(max_workers=4)
<span></span>
def register(name: str, description: str, args_model: type[BaseModel], fn) -&gt; None:
    REGISTRY[name] = (args_model, fn)
    SPECS.append(tool_from_model(name, description, args_model))   # LLM in Practice - 11
<span></span>
def run_tool(name: str, arguments: str, timeout: float = 5.0) -&gt; str:
    """Run one tool call. Always returns text; never raises."""
    if name not in REGISTRY:
        return f"ERROR: unknown tool '{name}'. Available tools: {', '.join(REGISTRY)}."
    args_model, fn = REGISTRY[name]
    try:
        args = args_model.model_validate_json(arguments or "{}")
    except ValidationError as e:
        problems = "; ".join(f"{'.'.join(map(str, err['loc'])) or 'arguments'}: {err['msg']}"
                             for err in e.errors())
        return f"ERROR: bad arguments for {name}: {problems}. Fix them and call again."
    future = POOL.submit(fn, **args.model_dump())
    try:
        result = future.result(timeout=timeout)
    except TimeoutError:
        return f"ERROR: {name} did not answer within {timeout:.0f} s. Do not retry now; tell the user."
    except Exception as e:
        return f"ERROR: {name} failed: {type(e).__name__}: {e}"
    return result if isinstance(result, str) else json.dumps(result, ensure_ascii=False)</code></pre>
<ul>
  <li><strong><code>model_validate_json</code></strong> catches invalid JSON and wrong fields in one step (LLM in Practice - 7).</li>
  <li><strong><code>e.errors()</code></strong> is the list of problems inside a <code>ValidationError</code>; each has a <code>loc</code> (which field) and a <code>msg</code> (what is wrong). We join them into one short line, which is easier for the model than the full error text.</li>
  <li><strong><code>ThreadPoolExecutor</code></strong> (from Python's <code>concurrent.futures</code>) runs the function in a background thread. <code>POOL.submit(fn, ...)</code> starts it and returns a <strong>future</strong>, a handle to a result that is not ready yet. <code>future.result(timeout=5)</code> waits at most 5 seconds, then raises <code>TimeoutError</code>.</li>
  <li><strong><code>except Exception</code></strong> catches any error inside the tool. In a normal program this is too broad; here it is the point: nothing a tool does may stop the agent.</li>
</ul>
<p class="note"><strong>A timeout does not stop the tool.</strong> Python cannot kill a thread, so the slow function keeps running in the background; you only stop waiting for it. For tools that must really be stopped (for example, running code), use a separate process. Part D does this with a Docker sandbox.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. See the model fix its own call</h2>
<p>We register the order tool with a stricter id rule, using <code>Field(pattern=...)</code>, and add a slow tool to test the timeout:</p>
<pre class="output" data-lang="python"><code>import time
from pydantic import Field
<span></span>
class GetOrderArgs(BaseModel):
    order_id: str = Field(pattern=r"^[A-Z]\d{4}$",
                          description="Order id like A1234: one capital letter and 4 digits")
<span></span>
class TrackArgs(BaseModel):
    order_id: str = Field(description="Order id like A1234")
<span></span>
def track_parcel(order_id: str) -&gt; dict:
    time.sleep(10)                      # the carrier's API is down today
    return {"location": "Hà Nội hub"}
<span></span>
# get_order() is the stub from LLM in Practice - 12
register("get_order", "Look up one order by its id: status, items, total.", GetOrderArgs, get_order)
register("track_parcel", "Live location of a shipped parcel from the carrier.", TrackArgs, track_parcel)
<span></span>
print(run_tool("check_order", '{"order_id": "A1234"}'))
print(run_tool("get_order", '{"order_id": "a1234"}'))
print(run_tool("get_order", '{"order_id": "A1234"'))       # broken JSON
print(run_tool("track_parcel", '{"order_id": "A1234"}'))</code></pre>
<p>Example output; yours will differ in small details. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>ERROR: unknown tool 'check_order'. Available tools: get_order, track_parcel.
ERROR: bad arguments for get_order: order_id: String should match pattern '^[A-Z]\d{4}$'. Fix them and call again.
ERROR: bad arguments for get_order: arguments: Invalid JSON: EOF while parsing an object at line 1 column 21. Fix them and call again.
ERROR: track_parcel did not answer within 5 s. Do not retry now; tell the user.</code></pre>
<p>Now the full round trip, with a customer who types the id in lower case. We use the round trip from LLM in Practice - 12 and 13, with <code>run_tool()</code> in place of <code>run_call()</code>, and repeat it while the model keeps asking for tools (at most 3 rounds):</p>
<pre class="output" data-lang="python"><code># client, MODEL, SYSTEM: LLM in Practice - 11; assistant_message: LLM in Practice - 12
messages = [{"role": "system", "content": SYSTEM},
            {"role": "user", "content": "đơn a1234 của mình giao chưa vậy?"}]
for round_ in range(3):
    r = client.chat.completions.create(model=MODEL, temperature=0, tools=SPECS, messages=messages)
    msg = r.choices[0].message
    if not msg.tool_calls:
        print("answer:", msg.content)
        break
    messages.append(assistant_message(msg))
    for call in msg.tool_calls:
        result = run_tool(call.function.name, call.function.arguments)
        print(f"round {round_ + 1}: {call.function.name}({call.function.arguments}) -&gt; {result[:70]}")
        messages.append({"role": "tool", "tool_call_id": call.id, "content": result})</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>round 1: get_order({"order_id":"a1234"}) -&gt; ERROR: bad arguments for get_order: order_id: String should match pa
round 2: get_order({"order_id":"A1234"}) -&gt; {"order_id": "A1234", "status": "shipped", "carrier": "GHN", "eta": "
answer: Đơn A1234 của bạn đã được gửi đi qua GHN, dự kiến giao ngày 16/12/2026 nhé.</code></pre>
<p>The model read the error, fixed the id and tried again, with no special code for this case. A loop of "call the model, run tools, repeat" is already a small agent; Agents - 3 makes it complete.</p>
</section>
<section class="chapter" id="section-4" data-level="nice">
<h2>4. Writing helpful error messages</h2>
<ul>
  <li><strong>Say what a correct value looks like:</strong> "order_id must look like A1234" helps; "invalid input" does not.</li>
  <li><strong>Say whether to retry:</strong> "Fix them and call again" for bad arguments; "Do not retry now; tell the user" for a service that is down. Otherwise the model may retry a dead service ten times.</li>
  <li><strong>Keep it short:</strong> no stack traces. They cost tokens and the model cannot use them. Log the full error for yourself (Agents - 5).</li>
  <li><strong>Never put secrets in errors:</strong> no database passwords or internal URLs; the model may repeat them to the user.</li>
</ul>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>tools=SPECS</code>, <code>message.tool_calls</code>, <code>assistant_message(msg)</code>, tool messages with <code>tool_call_id</code> (LLM in Practice - 11, 12).</li>
  <li><code>Model.model_validate_json(text)</code> and <code>ValidationError</code> (LLM in Practice - 7); <code>e.errors()</code> with <code>loc</code> and <code>msg</code> (section 2).</li>
  <li><code>Field(pattern=r"...")</code>: the string must match this regular expression (section 3).</li>
  <li><code>ThreadPoolExecutor</code>, <code>POOL.submit(fn, **kwargs)</code>, <code>future.result(timeout=...)</code>, <code>TimeoutError</code> (section 2).</li>
  <li><code>register(...)</code> and <code>run_tool(name, arguments)</code>: the registry from section 2.</li>
</ul>
</div>
<ol>
  <li>Register <code>calculate</code> from LLM in Practice - 13 and ask a question that divides by zero. What does the model tell the user?</li>
  <li>Ask "Where is my parcel A1234 right now?" so the model calls <code>track_parcel</code>. Does it follow "Do not retry now", or does it call the tool again?</li>
  <li>Make the error messages useless (<code>return "ERROR"</code>) and repeat the lower-case id test. How many rounds does the model need now, if it succeeds at all?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p>Each timeout costs 5 seconds. Print <code>round_</code> and the time with <code>time.perf_counter()</code> before and after each <code>run_tool()</code> call to see where the time goes.</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Tool calls fail in four ways: unknown tool, bad arguments, an exception, or too slow.</li>
  <li>One <code>run_tool()</code> catches all four and returns a short error as text. The agent never crashes.</li>
  <li>A timeout with <code>future.result(timeout=...)</code> stops the waiting, not the thread.</li>
  <li>Good errors say what was wrong, what a correct value looks like, and whether to retry.</li>
</ul>
</section>
