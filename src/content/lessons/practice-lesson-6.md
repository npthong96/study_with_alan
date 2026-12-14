---
title: "Build agent-lab/tools.py: a Tool Registry with Four Tools"
description: "Small practice for Lesson 6: put the tool registry in agent-lab/tools.py, add a calculator, a unit converter, date tools and one tool that fails sometimes, and log which tool the model chooses for ten questions."
date: 2026-12-14
topic: "LLM in Practice"
num: 15
kind: "practice"
label: "Practice - Lesson 6"
tags:
  - "LLM in Practice"
  - "Tools"
readingTime: 10
intro: "This practice puts Lesson 6 (LLM in Practice - 11 to 15) together and adds the next file to <code>agent-lab/</code>: <code>tools.py</code>, a registry of tools with schemas, safe execution and timeouts. Your agent in Unit 7 will use exactly this file. It takes about one to two hours."
objectives:
  - "Package register(), run_tool() and the tool specs in agent-lab/tools.py."
  - "Write four tools that follow the six tool rules, one of which fails sometimes."
  - "Log the model's tool choices and arguments for ten questions and find the misses."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. The task</h2>
<p>Build <code>agent-lab/tools.py</code> with the registry from LLM in Practice - 14 and these tools:</p>
<table>
  <thead><tr><th>Tool</th><th>Parameters</th><th>Returns</th></tr></thead>
  <tbody>
    <tr><td><code>calculate</code></td><td><code>a</code>, <code>b</code>, <code>op</code> (<code>+ - * /</code>)</td><td><code>{"result": ...}</code></td></tr>
    <tr><td><code>convert_units</code></td><td><code>value</code>, <code>from_unit</code>, <code>to_unit</code> (km, mi, kg, lb, c, f)</td><td><code>{"value": ..., "unit": ...}</code></td></tr>
    <tr><td><code>days_between</code></td><td><code>start</code>, <code>end</code> (YYYY-MM-DD, or <code>"today"</code>)</td><td><code>{"days": ...}</code></td></tr>
    <tr><td><code>get_exchange_rate</code></td><td><code>currency</code> (USD, EUR, JPY)</td><td>VND per unit; <strong>fails about 1 time in 3</strong>, like a real web API</td></tr>
  </tbody>
</table>
<p>Then ask these ten questions and log, for each one, the first tool the model chose and its arguments:</p>
<pre class="output" data-lang="python"><code>QUESTIONS = [
    "1.250.000 chia 3 là bao nhiêu?",
    "Đổi 42 km sang dặm.",
    "Còn bao nhiêu ngày nữa đến Tết 2027 (6/2/2027)?",
    "1 đô la Mỹ bằng bao nhiêu tiền Việt hôm nay?",
    "Một bao gạo 25 kg là bao nhiêu pound?",
    "Từ 2026-12-01 đến 2026-12-24 là mấy ngày?",
    "Nhiệt độ 100 độ F là bao nhiêu độ C?",
    "Thủ đô của Nhật Bản là gì?",
    "250 USD là bao nhiêu tiền Việt?",
    "Hôm nay là thứ mấy?",
]</code></pre>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Steps</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>chat()</code>, <code>client</code>, <code>MODEL</code> from <code>agent-lab/llm.py</code> (Practice - Lesson 4).</li>
  <li><code>tool_from_model(name, description, args_model)</code>: a tool definition from a Pydantic class (LLM in Practice - 11).</li>
  <li><code>tools=</code>, <code>message.tool_calls</code>, <code>call.function.name</code>, <code>call.function.arguments</code> (LLM in Practice - 11).</li>
  <li><code>register()</code>, <code>run_tool()</code>, <code>ThreadPoolExecutor</code> and <code>future.result(timeout=...)</code> (LLM in Practice - 14).</li>
  <li><code>Field(description=..., pattern=...)</code>, <code>Literal[...]</code> (LLM in Practice - 7, 14); the six tool rules and the tool-choice test (LLM in Practice - 15).</li>
</ul>
</div>
<ol>
  <li>Move <code>tool_from_model()</code>, <code>register()</code>, <code>run_tool()</code> and <code>SPECS</code> into <code>agent-lab/tools.py</code>.</li>
  <li>Write the four tools with Pydantic argument classes. Follow the six rules: verb-noun names, "when / when not" descriptions, strict types, short results, helpful errors.</li>
  <li>Make <code>get_exchange_rate</code> raise an error about 1 time in 3. Check by hand that <code>run_tool()</code> turns it into an <code>ERROR:</code> text.</li>
  <li>Write <code>log_choices(questions)</code>: for each question, print the first tool and its arguments (or <code>None</code>), and save the lines to <code>tool_choices.txt</code>.</li>
  <li>Mark each line right or wrong by hand. Fix the description of the tool with the most misses and run again.</li>
</ol>
<details class="lab">
  <summary>Hint for step 2: dates</summary>
  <div class="demo"><p>Python's built-in <code>datetime</code> module does the date work: <code>date.fromisoformat("2027-02-06")</code> turns text into a date, <code>date.today()</code> gives today, and subtracting two dates gives a <code>timedelta</code> whose <code>.days</code> is the number of days.</p></div>
</details>
<details class="lab">
  <summary>Hint for step 3: failing sometimes</summary>
  <div class="demo"><p><code>import random</code>; <code>if random.random() &lt; 0.33: raise ConnectionError("rate service unavailable")</code>. <code>random.random()</code> gives a number between 0 and 1.</p></div>
</details>
<details class="lab">
  <summary>Hint for step 5</summary>
  <div class="demo"><p>Questions 8 and 10 have traps: the capital of Japan needs no tool, and "what day is it" is not a <code>days_between</code> question (the model may call it with today and today). Both are useful findings, not failures of your code.</p></div>
</details>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Check yourself</h2>
<ul>
  <li><code>agent-lab/tools.py</code> exports <code>SPECS</code> and <code>run_tool()</code>, and nothing in it can crash the caller.</li>
  <li><code>run_tool("get_exchange_rate", '{"currency": "USD"}')</code> returns a rate most of the time and an <code>ERROR:</code> text otherwise.</li>
  <li>A ten-line log of tool choices, with your right/wrong marks, before and after one description fix.</li>
</ul>
<p>What to expect (example; yours will differ): with <code>qwen2.5:7b</code>, 8–9 of 10 first choices are right. Common misses: a calculation done "in the head" instead of with <code>calculate</code>, Vietnamese thousands dots read wrongly (<code>1.250.000</code> as 1.25), and a tool called for the capital of Japan. Question 9 needs two tools (rate, then multiply): the first choice is right if it is <code>get_exchange_rate</code>; the second step needs the agent loop in Unit 7.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Solution sketch</h2>
<p>Try it yourself first. Open this only if you get stuck.</p>
<details class="lab">
  <summary>Show a solution sketch</summary>
<pre class="output" data-lang="python"><code># agent-lab/tools.py
import json
import random
from concurrent.futures import ThreadPoolExecutor, TimeoutError
from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, ValidationError
<span></span>
REGISTRY: dict = {}
SPECS: list[dict] = []
POOL = ThreadPoolExecutor(max_workers=4)
<span></span>
def tool_from_model(name, description, args_model) -&gt; dict:
    return {"type": "function", "function": {
        "name": name, "description": description, "parameters": args_model.model_json_schema()}}
<span></span>
def register(name, description, args_model, fn) -&gt; None:
    REGISTRY[name] = (args_model, fn)
    SPECS.append(tool_from_model(name, description, args_model))
<span></span>
def run_tool(name: str, arguments: str, timeout: float = 5.0) -&gt; str:
    ...   # exactly as in LLM in Practice - 14
<span></span>
# --- calculate ---
class CalculateArgs(BaseModel):
    a: float = Field(description="First number, as a plain number: 1.250.000 VND is 1250000")
    b: float = Field(description="Second number, as a plain number")
    op: Literal["+", "-", "*", "/"]
<span></span>
def calculate(a, b, op):
    if op == "+": return {"result": a + b}
    if op == "-": return {"result": a - b}
    if op == "*": return {"result": a * b}
    if b == 0:
        return "ERROR: division by zero. Ask the user for a non-zero number."
    return {"result": a / b}
<span></span>
register("calculate", "Exact arithmetic on two numbers. Use it for EVERY calculation, "
         "even easy ones. Not for unit or currency conversion.", CalculateArgs, calculate)
<span></span>
# --- convert_units ---
Unit = Literal["km", "mi", "kg", "lb", "c", "f"]
FACTORS = {("km", "mi"): 0.621371, ("mi", "km"): 1.609344,
           ("kg", "lb"): 2.204623, ("lb", "kg"): 0.453592}
<span></span>
class ConvertArgs(BaseModel):
    value: float
    from_unit: Unit
    to_unit: Unit
<span></span>
def convert_units(value, from_unit, to_unit):
    if (from_unit, to_unit) == ("c", "f"):
        return {"value": round(value * 9 / 5 + 32, 2), "unit": "f"}
    if (from_unit, to_unit) == ("f", "c"):
        return {"value": round((value - 32) * 5 / 9, 2), "unit": "c"}
    if (from_unit, to_unit) not in FACTORS:
        return f"ERROR: cannot convert {from_unit} to {to_unit}. Pairs: km-mi, kg-lb, c-f."
    return {"value": round(value * FACTORS[(from_unit, to_unit)], 3), "unit": to_unit}
<span></span>
register("convert_units", "Convert length (km, mi), weight (kg, lb) or temperature (c, f). "
         "Not for money.", ConvertArgs, convert_units)
<span></span>
# --- days_between ---
class DaysArgs(BaseModel):
    start: str = Field(description="YYYY-MM-DD, or 'today'")
    end: str = Field(description="YYYY-MM-DD, or 'today'")
<span></span>
def days_between(start, end):
    d = lambda s: date.today() if s == "today" else date.fromisoformat(s)
    return {"days": (d(end) - d(start)).days}
<span></span>
register("days_between", "Number of days from start to end. Use 'today' for the current date.",
         DaysArgs, days_between)
<span></span>
# --- get_exchange_rate (fails sometimes) ---
RATES = {"USD": 25400, "EUR": 27500, "JPY": 168}
<span></span>
class RateArgs(BaseModel):
    currency: Literal["USD", "EUR", "JPY"]
<span></span>
def get_exchange_rate(currency):
    if random.random() &lt; 0.33:
        raise ConnectionError("rate service unavailable, try again in a minute")
    return {"currency": currency, "vnd_per_unit": RATES[currency]}
<span></span>
register("get_exchange_rate", "Today's rate: how many VND one unit of a foreign currency "
         "costs. Use it before converting money.", RateArgs, get_exchange_rate)</code></pre>
<pre class="output" data-lang="python"><code># log_choices.py
from llm import client, MODEL
from tools import SPECS
<span></span>
SYSTEM = "You are a helpful assistant. Use the tools for numbers, units, dates and rates."
<span></span>
def log_choices(questions, path="tool_choices.txt"):
    lines = []
    for q in questions:
        r = client.chat.completions.create(
            model=MODEL, temperature=0, tools=SPECS,
            messages=[{"role": "system", "content": SYSTEM}, {"role": "user", "content": q}])
        calls = r.choices[0].message.tool_calls
        first = f"{calls[0].function.name} {calls[0].function.arguments}" if calls else "None"
        lines.append(f"{first:60} | {q}")
        print(lines[-1])
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))</code></pre>
<p>Example output, first lines; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>calculate {"a":1250000,"b":3,"op":"/"}                       | 1.250.000 chia 3 là bao nhiêu?
convert_units {"value":42,"from_unit":"km","to_unit":"mi"}   | Đổi 42 km sang dặm.
days_between {"start":"today","end":"2027-02-06"}            | Còn bao nhiêu ngày nữa đến Tết 2027 (6/2/2027)?
get_exchange_rate {"currency":"USD"}                         | 1 đô la Mỹ bằng bao nhiêu tiền Việt hôm nay?</code></pre>
</details>
</section>
