---
title: "What an Agent Is: a Model in a Loop with Tools"
description: "The working definition of an AI agent, the ReAct idea (think, act, observe), why one round of tool calls is not enough, and the parts every agent has."
date: 2026-12-14
topic: "Agents"
num: 1
tags:
  - "Agents"
readingTime: 8
intro: "You can already make one round of tool calls. An <strong>agent</strong> is what you get when you let the model repeat that round as often as it needs: look something up, read the result, decide the next step, and stop when the task is done. In this lesson you see why one round is not enough, learn the <strong>ReAct</strong> idea behind every agent, and name the parts you will build in this unit."
objectives:
  - "Define an agent as a model that chooses tool calls in a loop until the task is done."
  - "Explain the ReAct cycle: think, act, observe."
  - "Show why a two-step question needs more than one round of tool calls."
  - "Name the parts of an agent: model, tools, loop, memory, stop rules, traces."
quiz:
  - question: "What makes a program an agent rather than a single tool call?"
    options:
      - "It uses a large model"
      - "The model decides the next step again and again, in a loop, until the task is done"
      - "It has a system prompt"
      - "It runs in the cloud"
    answer: 1
    explanation: "An agent repeats: the model chooses an action, your code runs it, the model sees the result and chooses again. The number of steps is not fixed in advance."
  - question: "In ReAct, what is the \"observe\" step?"
    options:
      - "The model reads the result of the action it asked for"
      - "The user watches the screen"
      - "Your code reads the system prompt"
      - "The model downloads new weights"
    answer: 0
    explanation: "Think → act (call a tool) → observe (read the tool result) → think again. The observation is the tool message."
  - question: "Why does \"How many weeks from today to Tết 2027?\" need two rounds?"
    options:
      - "The model is too small"
      - "The second step (divide by 7) needs the result of the first step (the number of days)"
      - "Tools can only be called once"
      - "The question is in Vietnamese"
    answer: 1
    explanation: "The model cannot ask for the division before it knows the number of days. Dependent steps need one round each."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. One round is not enough</h2>
<p>In LLM in Practice - 12 you wrote one round trip: the model asks for tools, your code runs them, the model answers. Try it on a question with two dependent steps, using the tools from Practice - Lesson 6:</p>
<pre class="output" data-lang="python"><code>question = "Còn bao nhiêu tuần nữa đến Tết 2027 (6/2/2027)?"   # "How many weeks until Tết 2027?"</code></pre>
<p>The model needs <code>days_between("today", "2027-02-06")</code> first, and only then <code>calculate(days, 7, "/")</code>. In one round, it asks for the first tool, gets 54 days, and then, in the final call, it asks for <code>calculate</code>, but there is no next round to run it. Or it divides in its head and gets it wrong (LLM in Practice - 4).</p>
<p>The fix is simple: <strong>keep going</strong>. While the model asks for tools, run them and call the model again. When it answers in text, stop. That loop is an agent.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. The definition we use</h2>
<p class="note"><strong>An agent is a model that decides, step by step, which tool to call next, in a loop, until the task is done.</strong></p>
<figure class="figure">
  <svg id="ag" viewBox="0 0 640 200" role="img" aria-labelledby="ag-title">
    <title id="ag-title">The agent loop: the model thinks and chooses an action; your code runs the tool; the result goes back to the model as an observation. The loop repeats until the model writes a final answer.</title>
    <style>
      #ag .code { fill: var(--panel); stroke: var(--muted); }
      #ag .model { fill: var(--accent-soft); stroke: var(--accent); }
      #ag .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #ag .s { font: 11px sans-serif; fill: var(--muted); text-anchor: middle; }
      #ag .h { font: 700 13px sans-serif; fill: var(--text); text-anchor: middle; }
      #ag .line { stroke: var(--muted); fill: none; marker-end: url(#ag-arrow); }
    </style>
    <defs><marker id="ag-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--muted)" /></marker></defs>
    <rect class="code" x="10" y="75" width="110" height="50" rx="6" /><text class="h" x="65" y="98">Task</text><text class="s" x="65" y="114">user message</text>
    <rect class="model" x="200" y="30" width="170" height="60" rx="6" /><text class="h" x="285" y="55">Model: think</text><text class="t" x="285" y="74">choose the next action</text>
    <rect class="code" x="200" y="120" width="170" height="60" rx="6" /><text class="h" x="285" y="145">Your code: act</text><text class="t" x="285" y="164">run the tool</text>
    <rect class="code" x="500" y="35" width="130" height="50" rx="6" /><text class="h" x="565" y="58">Final answer</text><text class="s" x="565" y="74">no tool call</text>
    <path class="line" d="M120 100 H160 V60 H198" />
    <path class="line" d="M300 90 V118" /><text class="s" x="345" y="108">tool_calls</text>
    <path class="line" d="M200 150 H170 V75 H198" /><text class="s" x="148" y="140">observe:</text><text class="s" x="148" y="154">tool result</text>
    <path class="line" d="M370 60 H498" /><text class="s" x="434" y="52">text answer</text>
  </svg>
  <figcaption>Figure 1. Think → act → observe, until the model answers in text instead of calling a tool.</figcaption>
</figure>
<p>This cycle is called <strong>ReAct</strong> (reason + act): the model <em>thinks</em> about what it knows, <em>acts</em> by calling a tool, <em>observes</em> the result, and thinks again. Modern models do the "think" part inside their reply (or in hidden reasoning tokens, LLM Basics - 10); the "act" is the tool call you know; the "observe" is the tool message.</p>
<p>For the Tết question, the loop runs like this:</p>
<pre class="output" data-lang="text"><code>step 1  think   : I need the number of days first.
        act     : days_between {"start": "today", "end": "2027-02-06"}
        observe : {"days": 54}
step 2  think   : Now divide by 7.
        act     : calculate {"a": 54, "b": 7, "op": "/"}
        observe : {"result": 7.714285714285714}
step 3  answer  : Còn khoảng 7,7 tuần (54 ngày) nữa là đến Tết 2027.</code></pre>
<p>(Example trace with today = 2026-12-14. The "think" lines are shown for clarity; a normal model often goes straight to the tool call.)</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. The parts of every agent</h2>
<table>
  <thead><tr><th>Part</th><th>What it is</th><th>Where you build it</th></tr></thead>
  <tbody>
    <tr><td>Model</td><td>chooses the next step</td><td><code>llm.py</code> (Practice - Lesson 4)</td></tr>
    <tr><td>Instructions</td><td>the system prompt: role, rules, when to stop</td><td>Unit 4</td></tr>
    <tr><td>Tools</td><td>what the agent can do</td><td><code>tools.py</code> (Practice - Lesson 6)</td></tr>
    <tr><td>The loop</td><td>call model → run tools → repeat</td><td>Agents - 3</td></tr>
    <tr><td>Memory</td><td>the growing <code>messages</code> list</td><td>LLM in Practice - 12; more in Part D</td></tr>
    <tr><td>Stop rules</td><td>step limit, token budget, no-progress check</td><td>Agents - 4</td></tr>
    <tr><td>Traces</td><td>a log of every step, for debugging</td><td>Agents - 5</td></tr>
  </tbody>
</table>
<p>Frameworks (Part D) give you all of these in one package. You build them in plain Python first, so you know what a framework does for you and can debug it when it goes wrong.</p>
</section>
<section class="chapter" id="section-4" data-level="nice">
<h2>4. How much freedom?</h2>
<p>"Agent" covers a range. At one end, your code fixes every step and the model only fills in text; at the other end, the model plans everything. More freedom handles more kinds of tasks, but is harder to test, slower and more expensive. Next lesson gives a rule for choosing; for most business tasks, the answer is "as little freedom as works".</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>tools=SPECS</code> and <code>run_tool(name, arguments)</code> from <code>agent-lab/tools.py</code> (Practice - Lesson 6).</li>
  <li><code>message.tool_calls</code>, <code>assistant_message(msg)</code>, tool messages with <code>tool_call_id</code> (LLM in Practice - 11, 12).</li>
</ul>
</div>
<ol>
  <li>Run the one-round <code>answer()</code> from LLM in Practice - 12 (exercise 1) on the Tết question with the tools from <code>tools.py</code>. Print the second reply's <code>tool_calls</code>: is the model asking for a step you never run?</li>
  <li>Write down, without code, the think → act → observe steps for "250 USD là bao nhiêu tiền Việt?". How many rounds does it need?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p>Two rounds: <code>get_exchange_rate</code>, then <code>calculate</code> with the rate. And remember that <code>get_exchange_rate</code> fails sometimes: then there is a retry, or an honest "the service is down".</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>An agent = a model that chooses tool calls in a loop until the task is done.</li>
  <li>ReAct: think → act (tool call) → observe (tool result) → repeat.</li>
  <li>Dependent steps need one round each, so one round of tool calls is not enough.</li>
  <li>Every agent has a model, instructions, tools, a loop, memory, stop rules and traces.</li>
</ul>
</section>
