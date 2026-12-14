---
title: "Chain-of-Thought in Practice, and When to Use a Reasoning Model"
description: "How to ask a normal model to think before it answers, how to read only the final answer in code, what it costs, and when a reasoning model is the better choice."
date: 2026-12-14
topic: "LLM in Practice"
num: 4
tags:
  - "LLM in Practice"
  - "Prompting"
readingTime: 10
intro: "In LLM Basics - 10 you saw that a model can do more work if it writes its steps before the answer. Here we turn that idea into a tool for your programs: a <strong>chain-of-thought</strong> prompt with a fixed answer line that code can read, a quick look at what it costs, and a simple rule for when to use a <strong>reasoning model</strong> instead."
objectives:
  - "Write a chain-of-thought prompt with a final answer line that code can parse."
  - "Measure the extra tokens that thinking costs."
  - "Choose between a plain prompt, chain-of-thought and a reasoning model."
quiz:
  - question: "Why should a chain-of-thought prompt end with a fixed line like \"ANSWER: ...\"?"
    options:
      - "It makes the model think harder"
      - "So your code can find the final answer and ignore the steps"
      - "The API needs it"
      - "It lowers the cost"
    answer: 1
    explanation: "The steps are for the model; your code only needs the result. A fixed marker makes it easy to read the answer with split()."
  - question: "For which task is chain-of-thought usually NOT worth it?"
    options:
      - "Computing an order total with a discount and shipping"
      - "Picking one of five labels for a short, clear message"
      - "Checking whether a refund follows a policy with several rules"
      - "Planning the steps of a multi-step task"
    answer: 1
    explanation: "Simple classification gains little from thinking, but every call becomes slower and more expensive. Use CoT for tasks with several steps."
  - question: "What is the main cost of chain-of-thought?"
    options:
      - "More output tokens, so more time and money per call"
      - "A bigger model download"
      - "It needs a GPU"
      - "It breaks JSON mode"
    answer: 0
    explanation: "Each step is written as output tokens, and output tokens are the slow and expensive part (LLM Basics - 14)."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. A task with several steps</h2>
<p>Support agents often need small calculations. A customer asks: "I bought 3 shirts at 120,000đ each, with 10% off the shirts, and 30,000đ shipping. How much do I pay?" The right answer is 360,000 − 36,000 + 30,000 = <strong>354,000đ</strong>. Ask for the number directly:</p>
<pre class="output" data-lang="python"><code># chat() is from LLM in Practice - 1
QUESTION = ("3 shirts at 120,000 VND each, 10% discount on the shirts only, "
            "shipping 30,000 VND. What is the total?")
<span></span>
print(chat([{"role": "system", "content": "Reply with the total in VND as a number only."},
            {"role": "user", "content": QUESTION}]))</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>351000</code></pre>
<p>Wrong: the model took 10% off the shipping too (390,000 × 0.9). It had to do three steps in its "head", in the few tokens of the answer.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Think first, then a fixed answer line</h2>
<p>Ask the model to write its steps first. Every step is more tokens, and every token is one more round of computation (LLM Basics - 10). Then ask for a <strong>fixed last line</strong>, so your code can read the result and ignore the steps:</p>
<pre class="output" data-lang="python"><code>COT_SYSTEM = """Solve the problem step by step.
Write each step on its own line.
Then write the final line exactly as: ANSWER: &lt;number&gt;"""
<span></span>
def solve(question: str) -&gt; tuple[str, str]:
    text = chat([{"role": "system", "content": COT_SYSTEM},
                 {"role": "user", "content": question}])
    answer = text.split("ANSWER:")[-1].strip() if "ANSWER:" in text else None
    return answer, text
<span></span>
answer, steps = solve(QUESTION)
print(steps)
print("parsed:", answer)</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>Step 1: Shirts cost 3 × 120,000 = 360,000 VND.
Step 2: The discount is 10% of 360,000 = 36,000 VND.
Step 3: Shirts after discount: 360,000 − 36,000 = 324,000 VND.
Step 4: Add shipping: 324,000 + 30,000 = 354,000 VND.
ANSWER: 354000
parsed: 354000</code></pre>
<ul>
  <li><code>split("ANSWER:")[-1]</code> takes the text after the <strong>last</strong> marker, in case the model also mentions the word earlier.</li>
  <li>If the marker is missing, return <code>None</code> and treat it as a failure. Never guess from the steps.</li>
  <li>To use the number, clean it first: <code>int(answer.replace(",", ""))</code> still fails on "354.000đ", so put it in a <code>try</code> block and count a failure as a wrong answer.</li>
</ul>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. What thinking costs</h2>
<p>The steps are output tokens, and output tokens are the slow and expensive part (LLM Basics - 14). Compare <code>usage.completion_tokens</code> for both prompts:</p>
<pre class="output" data-lang="python"><code>for name, system in [("direct", "Reply with the total in VND as a number only."),
                     ("cot", COT_SYSTEM)]:
    r = client.chat.completions.create(
        model=MODEL, temperature=0,
        messages=[{"role": "system", "content": system},
                  {"role": "user", "content": QUESTION}])
    print(f"{name:6} answer tokens: {r.usage.completion_tokens}")</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>direct answer tokens: 4
cot    answer tokens: 86</code></pre>
<p>About 20 times more output for one question. For one call that is nothing. For an agent that makes ten calls per customer and serves 1,000 customers a day, it is the main cost. So use chain-of-thought where it changes the result, not everywhere.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Plain prompt, chain-of-thought, or reasoning model?</h2>
<p>A <strong>reasoning model</strong> (LLM Basics - 10) does the thinking by itself: it was trained to, and it usually thinks better than a normal model told to "think step by step". Its thinking also costs tokens, often many more. A simple rule:</p>
<table>
  <thead><tr><th>Task</th><th>Use</th></tr></thead>
  <tbody>
    <tr><td>One clear step: classify, extract fields, rewrite</td><td>plain prompt (+ few-shot), normal model</td></tr>
    <tr><td>A few steps: a calculation, checking 2–3 rules</td><td>chain-of-thought with a normal model</td></tr>
    <tr><td>Many steps, or hard logic: planning, code, long policies</td><td>a reasoning model</td></tr>
    <tr><td>Latency matters (a live chat)</td><td>plain prompt; move the hard part to code (for example, compute the total in Python)</td></tr>
  </tbody>
</table>
<p>The last row is often the best answer for agents: <strong>do not let the model do arithmetic at all</strong>. Give it a calculator tool. You build exactly that in LLM in Practice - 11 to 15.</p>
<p>With a reasoning model, do not ask for steps in the prompt: it thinks anyway. Ask only for the final format. With the local thinking model from LLM Basics - 10, the thinking comes back in a separate field:</p>
<pre class="output" data-lang="python"><code>r = client.chat.completions.create(
    model="qwen3:1.7b", temperature=0,
    messages=[{"role": "system", "content": "Reply with the total in VND as a number only."},
              {"role": "user", "content": QUESTION}])
msg = r.choices[0].message
print("answer  :", msg.content)
print("thinking:", len(getattr(msg, "reasoning", "") or ""), "characters")
print("tokens  :", r.usage.completion_tokens)</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>answer  : 354000
thinking: 1214 characters
tokens  : 341</code></pre>
<p>Right answer, clean output, but about 4 times the tokens of the chain-of-thought prompt.</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>chat(messages)</code>: send messages, get the answer text (LLM in Practice - 1).</li>
  <li><code>r.usage.completion_tokens</code>: how many tokens the answer used (Setup - Ollama).</li>
  <li><code>r.choices[0].message.reasoning</code>: the thinking of a thinking model on Ollama (LLM Basics - 10).</li>
  <li><code>text.split("ANSWER:")[-1].strip()</code>: the text after the last marker (section 2).</li>
</ul>
</div>
<ol>
  <li>Write five order questions (discounts, shipping, "buy 2 get 1"). Score the direct prompt and the CoT prompt: how many are right?</li>
  <li>Run the CoT prompt on ten simple classification messages from LLM in Practice - 1 (ask for <code>ANSWER: &lt;label&gt;</code>). Does accuracy go up? How many more tokens does it cost?</li>
  <li>Make the model forget the marker: what does your code do? Make sure it returns <code>None</code> and does not crash.</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 1</summary>
  <div class="demo"><p>Compute the right totals in Python first and keep them in a list. Compare with <code>int(answer.replace(",", "").replace(".", ""))</code> inside a <code>try</code> block, and count a failed parse as wrong.</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Chain-of-thought: ask for steps first, then a fixed answer line that your code reads with <code>split()</code>.</li>
  <li>It helps tasks with several steps, not simple classification, and it costs many more output tokens.</li>
  <li>A reasoning model thinks better by itself, at an even higher token cost; ask it only for the final format.</li>
  <li>For arithmetic and exact rules, the best choice is often code: give the model a tool.</li>
</ul>
</section>
