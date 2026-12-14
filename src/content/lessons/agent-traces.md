---
title: "Traces: Log Every Step and Debug the Agent"
description: "Write one JSON line per agent event (model call, tool call, end of run) to a trace file, print traces in a readable form, and use them to find and fix the cause of a bad run."
date: 2026-12-14
topic: "Agents"
num: 5
tags:
  - "Agents"
  - "Evaluation"
readingTime: 10
intro: "When an agent gives a wrong answer, the answer alone does not tell you why. Did it pick the wrong tool? Pass a wrong argument? Ignore a good result? A <strong>trace</strong> records every step of a run, so you can read what happened after the fact. In this lesson you write traces as <strong>JSONL</strong> files, print them, and use one to fix a real bug."
objectives:
  - "Write one JSON line per event to a trace file for every agent run."
  - "Record the step, tool, arguments, result, tokens and time of each event."
  - "Read a trace to find the step where a run went wrong, and fix the cause."
quiz:
  - question: "What is JSONL?"
    options:
      - "A text file with one JSON object per line"
      - "A binary database format"
      - "A JSON file with comments"
      - "A Python library"
    answer: 0
    explanation: "JSON Lines: one complete JSON object per line. You can append a line at any time and read the file line by line."
  - question: "An agent answered with a wrong total. The trace shows calculate was called with a = 1.25 for \"1.250.000\". What do you fix first?"
    options:
      - "The final answer prompt"
      - "The calculate tool's parameter description (or the system prompt) about Vietnamese number format"
      - "The step limit"
      - "Nothing; it is random"
    answer: 1
    explanation: "The trace shows the exact step where it went wrong: the argument. Fix what caused it, then check the same task again."
  - question: "Why write the trace to a file instead of only printing it?"
    options:
      - "Files are faster than print"
      - "You can read and compare runs later, count stop reasons, and keep the evidence for a bug"
      - "The API needs it"
      - "print() does not work in agents"
    answer: 1
    explanation: "Printed lines are gone when the program ends. Trace files let you study many runs, compare before and after a fix, and build test sets from real failures."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. What to record</h2>
<p>A trace is a list of <strong>events</strong>, one per thing that happened, in order:</p>
<table>
  <thead><tr><th>Event</th><th>Fields</th></tr></thead>
  <tbody>
    <tr><td><code>start</code></td><td>run id, task, model, prompt version</td></tr>
    <tr><td><code>model</code></td><td>step, tokens, milliseconds, finish_reason, which tools it asked for</td></tr>
    <tr><td><code>tool</code></td><td>step, tool name, arguments, result (shortened), milliseconds, error yes/no</td></tr>
    <tr><td><code>end</code></td><td>stop reason, final answer, total steps, total tokens</td></tr>
  </tbody>
</table>
<p>We save each event as one line of JSON. A file of such lines is called <strong>JSONL</strong> (JSON Lines). It is easy to append to while the agent runs, and easy to read back one line at a time.</p>
<pre class="output" data-lang="json"><code>{"t": 0.0, "event": "start", "run": "20261214-101502", "task": "250 USD là bao nhiêu tiền Việt?", "model": "qwen2.5:7b"}
{"t": 1.84, "event": "model", "step": 1, "tokens": 702, "ms": 1840, "finish": "tool_calls", "calls": ["get_exchange_rate"]}
{"t": 1.85, "event": "tool", "step": 1, "name": "get_exchange_rate", "args": "{\"currency\":\"USD\"}", "result": "{\"currency\": \"USD\", \"vnd_per_unit\": 25400}", "ms": 1, "error": false}</code></pre>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Add traces to the loop</h2>
<p>A small <code>Tracer</code> opens one file per run and writes one line per event. Then <code>run_agent()</code> from Agents - 4 calls it at each event:</p>
<pre class="output" data-lang="python"><code># agent-lab/agent.py (version 3): the new parts
import json
import time
from pathlib import Path
<span></span>
TRACES = Path("traces")
<span></span>
class Tracer:
    def __init__(self, task: str):
        TRACES.mkdir(exist_ok=True)
        self.run = time.strftime("%Y%m%d-%H%M%S")
        self.path = TRACES / f"{self.run}.jsonl"
        self.t0 = time.perf_counter()
        self.log("start", run=self.run, task=task, model=MODEL)
<span></span>
    def log(self, event: str, **fields) -&gt; None:
        line = {"t": round(time.perf_counter() - self.t0, 2), "event": event, **fields}
        with open(self.path, "a", encoding="utf-8") as f:
            f.write(json.dumps(line, ensure_ascii=False) + "\n")</code></pre>
<ul>
  <li><code>time.strftime("%Y%m%d-%H%M%S")</code> turns the current time into text like <code>20261214-101502</code>: a simple run id that also sorts by time.</li>
  <li><code>time.perf_counter()</code> is a precise clock for measuring durations (LLM Basics - 4).</li>
  <li><code>Path.mkdir(exist_ok=True)</code> creates the folder if it is missing; <code>open(..., "a")</code> <strong>appends</strong>, so earlier lines stay.</li>
</ul>
<p>Inside <code>run_agent()</code>, create <code>tracer = Tracer(task)</code> at the start, then log around the model call and each tool call:</p>
<pre class="output" data-lang="python"><code>        t = time.perf_counter()
        r = client.chat.completions.create(model=MODEL, temperature=0, messages=messages, tools=SPECS)
        tracer.log("model", step=step, tokens=r.usage.total_tokens,
                   ms=round((time.perf_counter() - t) * 1000),
                   finish=r.choices[0].finish_reason,
                   calls=[c.function.name for c in r.choices[0].message.tool_calls or []])
        ...
            t = time.perf_counter()
            result = run_tool(call.function.name, call.function.arguments)
            tracer.log("tool", step=step, name=call.function.name, args=call.function.arguments,
                       result=result[:300], ms=round((time.perf_counter() - t) * 1000),
                       error=result.startswith("ERROR"))
        ...
    tracer.log("end", stop=reason, answer=answer, steps=step, tokens=tokens)</code></pre>
<p>Shorten long results (<code>[:300]</code>) so trace files stay readable, and add <code>"trace": tracer.path</code> to the dict that <code>run_agent()</code> returns, so you can open the trace of any run.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Read a trace</h2>
<p>Raw JSONL is hard to read. A ten-line printer helps:</p>
<pre class="output" data-lang="python"><code>def show_trace(path) -&gt; None:
    for line in open(path, encoding="utf-8"):
        e = json.loads(line)
        if e["event"] == "start":
            print(f"RUN {e['run']}  model={e['model']}\nTASK {e['task']}")
        elif e["event"] == "model":
            print(f"  [{e['t']:5.2f}s] step {e['step']} model  {e['tokens']:5} tok {e['ms']:5} ms -&gt; {e['calls'] or e['finish']}")
        elif e["event"] == "tool":
            mark = "!!" if e["error"] else "  "
            print(f"  [{e['t']:5.2f}s] step {e['step']} tool{mark}{e['name']} {e['args']} -&gt; {e['result'][:50]}")
        elif e["event"] == "end":
            print(f"END stop={e['stop']} steps={e['steps']} tokens={e['tokens']}\nANSWER {e['answer']}")</code></pre>
<p>Here is the trace of a run that gave a wrong answer:</p>
<pre class="output" data-lang="python"><code>result = run_agent("Mình mua 3 đơn, mỗi đơn 1.250.000đ. Tổng cộng bao nhiêu?")
show_trace(result["trace"])</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>RUN 20261214-101733  model=qwen2.5:7b
TASK Mình mua 3 đơn, mỗi đơn 1.250.000đ. Tổng cộng bao nhiêu?
  [ 1.91s] step 1 model    689 tok  1910 ms -&gt; ['calculate']
  [ 1.91s] step 1 tool  calculate {"a":3,"b":1.25,"op":"*"} -&gt; {"result": 3.75}
  [ 3.02s] step 2 model    741 tok  1108 ms -&gt; stop
END stop=answer steps=2 tokens=1430
ANSWER Tổng cộng là 3,75 đồng.</code></pre>
<p>The tool worked; the <strong>argument</strong> was wrong: the model read the Vietnamese thousands dots in <code>1.250.000</code> as a decimal point. Without the trace you might have blamed the calculator or the final prompt. The fix goes where the mistake starts: the description of <code>a</code> and <code>b</code> in <code>CalculateArgs</code> ("as a plain number: 1.250.000 VND is 1250000"), plus the same rule in the system prompt. Run the same task again and check the new trace.</p>
<p class="note"><strong>Turn bad runs into tests.</strong> Every bug you find in a trace becomes a new test task. Over time, these tasks become your agent's test set: Part D runs them automatically after every change.</p>
</section>
<section class="chapter" id="section-4" data-level="nice">
<h2>4. Many runs at once</h2>
<p>With one file per run, you can also look at many runs together: read every <code>end</code> event in <code>traces/</code> and count the stop reasons, the average steps and tokens, and how often each tool returned an error. Those numbers tell you where to look first. In Part D you will send the same events to a tracing tool (Langfuse) that shows them in a web page; the idea is exactly what you built here.</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>json.dumps(obj, ensure_ascii=False)</code>, <code>json.loads(line)</code> (LLM in Practice - 12, Agents - 4).</li>
  <li><code>time.perf_counter()</code>, <code>time.strftime("%Y%m%d-%H%M%S")</code> (section 2).</li>
  <li><code>Path.mkdir(exist_ok=True)</code>, <code>open(path, "a", encoding="utf-8")</code> (section 2).</li>
  <li><code>r.usage.total_tokens</code>, <code>finish_reason</code>, <code>message.tool_calls</code> (Setup - Ollama, LLM in Practice - 11).</li>
  <li><code>run_agent()</code> with stop reasons (Agents - 4); <code>Tracer</code> and <code>show_trace()</code> (sections 2 and 3).</li>
</ul>
</div>
<ol>
  <li>Add the <code>Tracer</code> to your <code>run_agent()</code>. Run the "3 orders" task, find the wrong step in the trace, fix it, and run again.</li>
  <li>Write <code>summary(folder)</code> that reads the <code>end</code> event of every trace and prints the count of each stop reason and the average tokens.</li>
  <li>Find the slowest step in five traces. Is the time spent in the model or in a tool?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p><code>for path in Path("traces").glob("*.jsonl")</code> loops over the files. The <code>end</code> event is the last line: <code>json.loads(open(path, encoding="utf-8").readlines()[-1])</code>.</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>A trace records every event of a run: start, each model call, each tool call, end.</li>
  <li>JSONL (one JSON object per line) is simple to append and to read back.</li>
  <li>Read the trace to find the first step that went wrong, and fix the cause there.</li>
  <li>Turn each bug you find into a test task.</li>
</ul>
</section>
