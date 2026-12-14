---
title: "Reasoning Models: LLMs That \"Think\" Before They Answer"
description: "How reasoning models differ from normal LLMs, how they are trained with reinforcement learning, and when the extra thinking is worth the cost. With real tests on a local thinking model."
date: 2026-12-11
topic: "LLM Basics"
num: 10
tags:
  - "LLM Basics"
readingTime: 30
intro: "Since 2024, a new kind of LLM has appeared: <strong>reasoning models</strong>, such as OpenAI o1 and DeepSeek-R1. Before they answer, they write a long chain of thoughts. This makes them much better at math, code and planning, but also slower and more expensive. In this lesson you learn how they work and when to use them, and you test every idea on a small thinking model on your own computer."
objectives:
  - "Explain what a reasoning model does differently from a normal model."
  - "Describe how reasoning models are trained with reinforcement learning."
  - "Explain the idea of test-time compute."
  - "Decide when a reasoning model is worth the extra cost."
  - "Read the thinking, count thinking tokens and switch thinking on and off with the OpenAI API on a local model."
quiz:
  - question: "What does a reasoning model do before it writes the final answer?"
    options:
      - "It searches the internet"
      - "It writes thinking tokens to work through the problem"
      - "It asks the user for more details"
      - "It runs a smaller model first"
    answer: 1
    explanation: "Reasoning models write a chain of thoughts first, like scratch paper in an exam. Every thinking token is one more step of work."
  - question: "What is the difference between CoT prompting and a reasoning model?"
    options:
      - "There is no difference"
      - "CoT prompting asks a normal model to think step by step; a reasoning model has this behavior trained in"
      - "CoT prompting only works for images"
      - "Reasoning models cannot think step by step"
    answer: 1
    explanation: "CoT prompting is a prompt trick (in section 2 it fixed qwen2.5's multiplication). Reasoning models are trained, often with RL, to think long and check their work without being asked."
  - question: "What kind of reward is mainly used to train reasoning models?"
    options:
      - "How long the answer is"
      - "Verifiable rewards, like a correct math answer or passing code tests"
      - "How many emojis the answer has"
      - "The number of users who asked the question"
    answer: 1
    explanation: "The reward is checked automatically, like the reward() function in section 3: is the final answer correct, or do the tests pass?"
  - question: "What does \"test-time compute\" mean?"
    options:
      - "The time needed to run unit tests"
      - "Using more computation when the model answers, for example by thinking longer"
      - "Training the model on the test set"
      - "Making the model smaller"
    answer: 1
    explanation: "Reasoning models trade extra time and tokens at answer time for higher accuracy. In section 4, thinking took qwen3 from 2/6 to 6/6 on multiplication, but used about 200 times more output tokens."
  - question: "Which task is the WORST fit for a reasoning model?"
    options:
      - "Fixing a hard bug in code"
      - "Solving a multi-step math problem"
      - "Extracting the date from 1 million short emails"
      - "Planning the steps of a complex agent task"
    answer: 2
    explanation: "A simple, high-volume task needs speed and low cost. Extra thinking adds cost without real benefit, like the 200 tokens qwen3 spent on \"What is the capital of France?\""
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. Thinking in tokens</h2>
<p>Remember from LLM Basics - 2: an LLM does a <strong>fixed amount of work for each token</strong> it writes. A normal model must start the answer right away. For a hard question, that is like an exam where you must write the final answer at once, with no scratch paper. If the first words are wrong, the model usually keeps going in the wrong direction.</p>
<p>A reasoning model gets scratch paper. It first writes <strong>thinking tokens</strong>: it breaks the problem into steps, tries ideas, checks its work and fixes mistakes. Only then does it write the final answer. Every thinking token is one more step of work the model can use.</p>
<figure class="figure">
  <svg id="think" viewBox="0 0 640 200" role="img" aria-labelledby="think-title">
    <title id="think-title">A normal model starts the answer right after the question. A reasoning model first writes many thinking tokens, then the answer.</title>
    <style>
      #think .q { fill: var(--accent-soft); stroke: var(--accent); }
      #think .th { fill: rgba(120, 120, 120, 0.12); stroke: var(--muted); }
      #think .a { fill: rgba(248, 117, 43, 0.18); stroke: var(--highlight); }
      #think .h { font: 700 13px sans-serif; fill: var(--text); }
      #think .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #think .l { font: 12px sans-serif; fill: var(--muted); }
    </style>
    <text class="h" x="10" y="22">Normal model</text>
    <rect class="q" x="10" y="32" width="130" height="30" rx="4" /><text class="t" x="75" y="52">Is 221 prime?</text>
    <rect class="a" x="146" y="32" width="56" height="30" rx="4" /><text class="t" x="174" y="52">Yes</text>
    <text class="l" x="214" y="52">answers at once, no room to work it out</text>
    <text class="h" x="10" y="100">Reasoning model</text>
    <rect class="q" x="10" y="110" width="130" height="30" rx="4" /><text class="t" x="75" y="130">Is 221 prime?</text>
    <rect class="th" x="146" y="110" width="88" height="30" rx="4" /><text class="t" x="190" y="130">try 7 …</text>
    <rect class="th" x="238" y="110" width="88" height="30" rx="4" /><text class="t" x="282" y="130">try 11 …</text>
    <rect class="th" x="330" y="110" width="104" height="30" rx="4" /><text class="t" x="382" y="130">13 × 17 = 221</text>
    <rect class="th" x="438" y="110" width="88" height="30" rx="4" /><text class="t" x="482" y="130">check …</text>
    <rect class="a" x="530" y="110" width="56" height="30" rx="4" /><text class="t" x="558" y="130">No</text>
    <rect class="q" x="10" y="170" width="14" height="14" rx="2" /><text class="l" x="30" y="182">question</text>
    <rect class="th" x="110" y="170" width="14" height="14" rx="2" /><text class="l" x="130" y="182">thinking tokens (scratch paper)</text>
    <rect class="a" x="330" y="170" width="14" height="14" rx="2" /><text class="l" x="350" y="182">answer tokens</text>
  </svg>
  <figcaption>Figure 1. A reasoning model writes thinking tokens before the answer. Every token is one more step of work.</figcaption>
</figure>
<h3>Before you start: a model that can think</h3>
<p>Your <code>qwen2.5:1.5b</code> is a normal model. For this lesson, download <code>qwen3:1.7b</code>, a small model of about the same size that <strong>can think</strong>. Downloading is done with the Ollama command line, because the OpenAI API cannot download models:</p>
<pre class="output" data-lang="bash"><code>ollama pull qwen3:1.7b     # about 1.4 GB, a small model that can think</code></pre>
<pre class="output" data-lang="shellsession"><code>$ ollama show qwen3:1.7b | head -14
  Model
    architecture        qwen3
    parameters          2.0B
    context length      40960
    embedding length    2048
    quantization        Q4_K_M
    template source     go_template
<span></span>
  Capabilities
    completion
    tools
    thinking
        levels     false, true
        default    true</code></pre>
<p>Under <strong>Capabilities</strong>, <code>thinking</code> means the model can think. <code>levels false, true</code> means you can only switch it off or on (some other models have levels like low / medium / high), and <code>default true</code> means it thinks unless you say no.</p>
<h3>Step 1: a helper to ask questions</h3>
<p>As in the other lessons, we use the OpenAI API pointed at your local Ollama server. The helper <strong>streams</strong> the answer (LLM Basics - 6) and keeps the <strong>thinking</strong> and the <strong>answer</strong> apart. We stream because Ollama sends the thinking and the answer in separate pieces, and counting the thinking pieces gives the number of thinking tokens.</p>
<pre class="output" data-lang="python"><code>import time
from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
<span></span>
def ask(question, model="qwen3:1.7b", system=None, think=None, temperature=0, max_tokens=3000, **options):
    """Stream one answer. Keep the thinking and the answer apart, and time them."""
    messages = [{"role": "system", "content": system}] if system else []
    messages.append({"role": "user", "content": question})
    if think is False:
        options["reasoning_effort"] = "none"          # Ollama: switch thinking off
    start = time.perf_counter()
    stream = client.chat.completions.create(
        model=model, messages=messages, temperature=temperature, max_tokens=max_tokens,
        stream=True, stream_options={"include_usage": True}, **options,
    )
    thinking, answer, think_tokens, finish, usage = "", "", 0, None, None
    for chunk in stream:
        if chunk.choices:
            delta = chunk.choices[0].delta
            if getattr(delta, "reasoning", None):      # Ollama sends the thinking here
                thinking += delta.reasoning
                think_tokens += 1                       # about one token per chunk
            if delta.content:
                answer += delta.content
            finish = chunk.choices[0].finish_reason or finish
        if chunk.usage:                                 # the last chunk has the usage
            usage = chunk.usage
    return {"thinking": thinking, "answer": answer.strip(), "think_tokens": think_tokens,
            "usage": usage, "finish": finish, "seconds": time.perf_counter() - start}</code></pre>
<ul>
  <li>Ollama sends the thinking in an extra field, <code>delta.reasoning</code>, and the answer in the normal <code>delta.content</code>. (OpenAI's own cloud API does <em>not</em> show the thinking text. It only gives the number of thinking tokens, in <code>usage.completion_tokens_details.reasoning_tokens</code>.)</li>
  <li><code>reasoning_effort="none"</code> switches thinking off. It is the same parameter OpenAI uses for its reasoning models.</li>
  <li><code>usage.completion_tokens</code> counts <strong>all</strong> output tokens: thinking + answer.</li>
</ul>
<h3>Step 2: watch it think</h3>
<pre class="output" data-lang="python"><code>r = ask("Is 221 a prime number? Answer yes or no.", system="Answer in one short sentence.")
print("THINKING (start):", r["thinking"][:300])
print("...")
print("THINKING (end):", r["thinking"][-250:])
print()
print("ANSWER:", r["answer"])
print()
print(f"thinking ≈ {r['think_tokens']} tokens | all output tokens: {r['usage'].completion_tokens}"
      f" | time {r['seconds']:.1f} s")</code></pre>
<pre class="output" data-lang="text"><code>THINKING (start): Okay, let's see. The user is asking if 221 is a prime number. I need to determine that. First, I remember that a prime number is a number greater than 1 that has no divisors other than 1 and itself. So, I need to check if 221 can be divided by any numbers other than 1 and 221.
<span></span>
Let me start by check
...
THINKING (end): y 11.
<span></span>
Then 13. Let's check 13 times 17. 13*17 is 221. Wait, that's exactly 221! So 13 multiplied by 17 equals 221. Therefore, 221 is not a prime number because it has factors other than 1 and itself.
<span></span>
So the answer is no, 221 is not a prime number.
<span></span>
<span></span>
ANSWER: No.
<span></span>
thinking ≈ 478 tokens | all output tokens: 485 | time 4.0 s</code></pre>
<p>The answer is just “No.”, but the model wrote about <strong>480 thinking tokens</strong> first: it remembered what a prime is, tried small divisors one by one, found 13 × 17 = 221, and checked the multiplication again. You did not ask it to think; it does this by itself. Also look at the cost: <code>completion_tokens</code> is 485, so almost all the output tokens (and the 4 seconds) went into thinking.</p>
<p class="note">Your output will not be word for word the same. Small models on a GPU are not perfectly repeatable even at <code>temperature=0</code> (LLM Basics - 8), but the pattern stays.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Chain-of-thought: from prompt trick to training</h2>
<p>In 2022, researchers found that simply asking a normal model to “think step by step”, or showing examples with written steps, made it much better at math. This is called <strong>chain-of-thought (CoT) prompting</strong>. You will use it in Lesson 4. Try it on your normal model, <code>qwen2.5:1.5b</code>:</p>
<pre class="output" data-lang="python"><code>DIRECT = "Give only the final answer as a number. No explanation."
STEPS = "Think step by step. Write your steps, then end with the final answer as a number on the last line."
<span></span>
q = "What is 876 * 64?"
print("Answer only:", ask(q, model="qwen2.5:1.5b", system=DIRECT)["answer"])
print()
print("Step by step:")
print(ask(q, model="qwen2.5:1.5b", system=STEPS)["answer"])
print()
print("Correct:", 876 * 64)</code></pre>
<pre class="output" data-lang="text"><code>Answer only: 56144
<span></span>
Step by step:
To find the product of 876 and 64, I'll follow these steps:
<span></span>
1. Break down the multiplication into simpler parts:
   876 * 64 = 876 * (60 + 4)
2. Distribute the multiplication:
   876 * 60 + 876 * 4
3. Calculate each part separately:
   876 * 60 = 52560
   876 * 4 = 3504
4. Add the results together:
   52560 + 3504 = 56064
<span></span>
Therefore, the final answer is 56064.
<span></span>
Correct: 56064</code></pre>
<p>With “answer only”, the model must write the number at once and gets it wrong. With “step by step”, it splits the problem into small, easy steps (876 × 60 and 876 × 4) and then just adds two numbers. Each step is easy enough for one token's worth of work. <strong>The written steps are the scratch paper.</strong></p>
<p>Reasoning models take this idea further: the thinking is <strong>trained into the model</strong>. You saw it in section 1: nobody asked <code>qwen3</code> to think step by step, and it still wrote a long, careful chain, checked its result, and went back when needed. Section 4 compares the two on the same tasks.</p>
</section>
<section class="chapter" id="section-3" data-level="nice">
<h2>3. How reasoning models are trained</h2>
<p>The key method is <strong>reinforcement learning with verifiable rewards</strong>. It builds on the preference tuning from LLM Basics - 3, but the reward does not come from people. It comes from a program that checks the answer:</p>
<ol>
  <li>Give the model a problem whose answer can be checked automatically: a math problem with a known answer, or a coding task with tests.</li>
  <li>Let the model write several attempts, each with its own thinking.</li>
  <li>Give a reward to the attempts with the correct answer (or passing tests).</li>
  <li>Update the model so that the thinking that led to correct answers becomes more likely.</li>
</ol>
<figure class="figure">
  <svg id="rl" viewBox="0 0 640 250" role="img" aria-labelledby="rl-title">
    <title id="rl-title">The training loop: give a problem, let the model make several attempts, check each answer automatically, and update the model to make the good attempts more likely.</title>
    <style>
      #rl .box { fill: var(--accent-soft); stroke: var(--accent); }
      #rl .ok { fill: rgba(46, 125, 50, 0.15); stroke: #2e7d32; }
      #rl .bad { fill: rgba(198, 40, 40, 0.15); stroke: #c62828; }
      #rl .h { font: 700 13px sans-serif; fill: var(--text); text-anchor: middle; }
      #rl .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
      #rl .arrow { stroke: var(--muted); fill: none; marker-end: url(#rl-head); }
    </style>
    <defs><marker id="rl-head" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" /></marker></defs>
    <rect class="box" x="10" y="70" width="120" height="50" rx="6" /><text class="h" x="70" y="92">1. Problem</text><text class="t" x="70" y="110">answer is known</text>
    <path class="arrow" d="M130 95 H170" />
    <rect class="ok" x="175" y="14" width="150" height="34" rx="4" /><text class="t" x="250" y="36">attempt 1 → 3</text>
    <rect class="bad" x="175" y="56" width="150" height="34" rx="4" /><text class="t" x="250" y="78">attempt 2 → 4</text>
    <rect class="ok" x="175" y="98" width="150" height="34" rx="4" /><text class="t" x="250" y="120">attempt 3 → 3</text>
    <rect class="bad" x="175" y="140" width="150" height="34" rx="4" /><text class="t" x="250" y="162">attempt 4 → 2</text>
    <text class="t" x="250" y="194">2. several attempts, each with thinking</text>
    <path class="arrow" d="M325 95 H365" />
    <rect class="box" x="370" y="70" width="120" height="50" rx="6" /><text class="h" x="430" y="92">3. Check</text><text class="t" x="430" y="110">reward 1 or 0</text>
    <path class="arrow" d="M490 95 H520" />
    <rect class="box" x="525" y="70" width="105" height="50" rx="6" /><text class="h" x="577" y="92">4. Update</text><text class="t" x="577" y="110">good thinking ↑</text>
    <path class="arrow" d="M577 120 V240 H70 V124" />
    <text class="t" x="320" y="234">repeat with many problems</text>
  </svg>
  <figcaption>Figure 2. Reinforcement learning with verifiable rewards. Nobody writes the thinking; only the final answer is checked.</figcaption>
</figure>
<h3>Steps 1–3 on your computer</h3>
<p>We cannot train a model here (that needs much more GPU and the <code>transformers</code> library), but we can do steps 1 to 3 and see the numbers the update would use. A <strong>verifiable reward</strong> is just a small function. We let the model try one problem 4 times, with <code>temperature=0.8</code> so the attempts are different (LLM Basics - 5), and a different <code>seed</code> for each attempt so you can repeat it:</p>
<pre class="output" data-lang="python"><code>import re
<span></span>
def reward(answer, expected):
    """A verifiable reward: 1 if the last number in the answer is right, else 0."""
    numbers = re.findall(r"\d+", answer.replace(",", ""))
    return 1 if numbers and int(numbers[-1]) == expected else 0
<span></span>
question = "How many times does the letter l appear in the word parallel?"
group = [ask(question, system=DIRECT, temperature=0.8, seed=i) for i in range(4)]   # 4 attempts
rewards = [reward(r["answer"], 3) for r in group]
mean = sum(rewards) / len(rewards)
for i, (r, rw) in enumerate(zip(group, rewards), 1):
    print(f"attempt {i}: answer {r['answer']!r:5} | thinking ≈ {r['think_tokens']:4} tokens"
          f" | reward {rw} | advantage {rw - mean:+.2f}")</code></pre>
<pre class="output" data-lang="text"><code>attempt 1: answer '2'   | thinking ≈  562 tokens | reward 0 | advantage -0.25
attempt 2: answer '3'   | thinking ≈  663 tokens | reward 1 | advantage +0.75
attempt 3: answer '2'   | thinking ≈  289 tokens | reward 0 | advantage -0.25
attempt 4: answer '2'   | thinking ≈  316 tokens | reward 0 | advantage -0.25</code></pre>
<p>Only attempt 2 found the right answer (“parallel” has three l's). The <strong>advantage</strong> is the reward minus the average reward of the group (0.25 here): attempt 2 did <em>better</em> than the group (+0.75), the others did worse (−0.25). In step 4, training makes the thinking of attempt 2 more likely and the thinking of the others a little less likely. This idea, comparing a <strong>group</strong> of attempts for the same problem, is the RL method <strong>GRPO</strong>, which DeepSeek used. It needs no separate model to judge the answers.</p>
<p class="note">If all 4 attempts were right (or all wrong), every advantage would be 0, and the model would learn nothing from this problem. (Our first try used the word “bookkeeper”, and all 4 attempts were right.) So training uses problems that are not too easy and not too hard for the model.</p>
<p>DeepSeek-R1 (2025) showed that with this kind of training, the model learns by itself to write longer thoughts, check its work, and go back when it finds a mistake, like the “let me verify the multiplication again” you saw in section 1. Nobody wrote those behaviors as rules.</p>
<p>CV comparison: this is like training a detector where the only signal is “did the final box match the ground truth?”, and the model must discover the useful intermediate steps by itself.</p>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Test-time compute</h2>
<p>Before reasoning models, the main way to get a smarter model was to make it bigger and train it longer (<em>train-time compute</em>). Reasoning models add a second way: let the model <strong>think longer when it answers</strong> (<em>test-time compute</em>). Let us measure it. We give 6 multiplications and 6 letter-counting questions to four setups, and check every answer with <code>reward()</code>:</p>
<pre class="output" data-lang="python"><code>import random
<span></span>
random.seed(0)
math_tasks = [(f"What is {a} * {b}?", a * b)
              for a, b in [(random.randint(100, 999), random.randint(11, 99)) for _ in range(6)]]
words = [("strawberry", "r"), ("bookkeeper", "e"), ("mississippi", "s"),
         ("raspberry", "r"), ("committee", "m"), ("parallel", "l")]
letter_tasks = [(f"How many times does the letter {l} appear in the word {w}?", w.count(l))
                for w, l in words]
<span></span>
ways = {
    "qwen2.5, answer only":  dict(model="qwen2.5:1.5b", system=DIRECT),
    "qwen2.5, step by step": dict(model="qwen2.5:1.5b", system=STEPS),
    "qwen3, thinking off":   dict(system=DIRECT, think=False),
    "qwen3, thinking on":    dict(system=DIRECT),
}
for task_name, tasks in [("Multiply", math_tasks), ("Count letters", letter_tasks)]:
    print(task_name)
    for way, settings in ways.items():
        results = [ask(q, **settings) for q, _ in tasks]
        score = sum(reward(r["answer"], expected) for r, (_, expected) in zip(results, tasks))
        tokens = sum(r["usage"].completion_tokens for r in results)
        seconds = sum(r["seconds"] for r in results)
        cut = sum(r["finish"] == "length" for r in results)
        print(f"  {way:22} {score}/6 right | {tokens:5} output tokens | {seconds:5.1f} s | cut off: {cut}")</code></pre>
<pre class="output" data-lang="text"><code>Multiply
  qwen2.5, answer only   1/6 right |    35 output tokens |   0.3 s | cut off: 0
  qwen2.5, step by step  6/6 right |   917 output tokens |   6.7 s | cut off: 0
  qwen3, thinking off    2/6 right |    35 output tokens |   0.4 s | cut off: 0
  qwen3, thinking on     6/6 right |  6804 output tokens |  55.9 s | cut off: 0
Count letters
  qwen2.5, answer only   1/6 right |    12 output tokens |   0.1 s | cut off: 0
  qwen2.5, step by step  2/6 right |   848 output tokens |   6.1 s | cut off: 0
  qwen3, thinking off    1/6 right |    12 output tokens |   0.1 s | cut off: 0
  qwen3, thinking on     4/6 right |  4743 output tokens |  39.4 s | cut off: 0</code></pre>
<p class="note">This takes about two minutes, almost all of it in the “thinking on” rows.</p>
<p>What the table shows:</p>
<ul>
  <li><strong>Thinking helps a lot.</strong> The same <code>qwen3</code> model goes from 2/6 to 6/6 on multiplication and from 1/6 to 4/6 on counting letters, just by thinking first.</li>
  <li><strong>Thinking costs a lot.</strong> 35 output tokens became 6,804 (about 200 times more), and 0.4 s became 56 s. You pay for this time, and with a cloud API, for these tokens.</li>
  <li><strong>For an easy method, a prompt is enough.</strong> Multiplication has a known recipe, so “step by step” makes the normal model perfect with only 917 tokens: much cheaper than thinking.</li>
  <li><strong>Trained thinking is better on trickier tasks.</strong> Counting letters is hard for LLMs, because they see tokens, not letters (LLM Basics - 1). The written steps of <code>qwen2.5</code> are not checked, so it got 2/6. <code>qwen3</code> spells the word, counts, and recounts, so it got 4/6. Still not perfect: it is a very small model.</li>
</ul>
<h3>Controlling the thinking</h3>
<p>Many APIs let you choose how much to think, with a “reasoning effort” (<code>reasoning_effort="low"</code>, <code>"medium"</code>, <code>"high"</code>) or a “thinking budget” in tokens. <code>qwen3</code> only has on and off (<code>levels false, true</code> in <code>ollama show</code>), so here <code>"none"</code> is the only useful value.</p>
<p class="note">Thinking tokens are <strong>output tokens</strong>: they are in <code>usage.completion_tokens</code>, a cloud API bills them, and they use space in the context window (LLM Basics - 4). They also count toward <code>max_tokens</code>. If <code>max_tokens</code> is too small, the model can stop <em>while still thinking</em>: the answer is empty and <code>finish_reason</code> is <code>"length"</code>. This happened in one of our test runs: one multiplication used all 3,000 tokens for thinking. Always check <code>finish_reason</code>.</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. When should you use a reasoning model?</h2>
<table>
  <thead><tr><th>Good fit</th><th>Poor fit</th></tr></thead>
  <tbody>
    <tr><td>Math and logic problems</td><td>Simple questions and lookups</td></tr>
    <tr><td>Writing or fixing hard code</td><td>Extracting fields from text (Lesson 5)</td></tr>
    <tr><td>Multi-step planning, for example in agents</td><td>Short chat replies where speed matters</td></tr>
    <tr><td>Questions where a mistake is costly</td><td>High-volume tasks where cost matters most</td></tr>
  </tbody>
</table>
<p>On easy tasks, reasoning models “overthink”: they spend many tokens for nothing. Try the easiest question you can think of:</p>
<pre class="output" data-lang="python"><code>q = "What is the capital of France?"
for think in [False, True]:
    r = ask(q, think=think)
    print(f"thinking {'on ' if think else 'off'}: {r['answer'][:40]!r:42} | output tokens "
          f"{r['usage'].completion_tokens:4} | {r['seconds']:.1f} s")</code></pre>
<pre class="output" data-lang="text"><code>thinking off: 'The capital of France is **Paris**.'      | output tokens   10 | 0.1 s
thinking on : 'The capital of France is **Paris**. It i' | output tokens  200 | 1.6 s</code></pre>
<p>The same answer, but 20 times more tokens and 16 times more time. Multiply that by a million requests and it is a big bill. A common design is to use a fast normal model (or thinking off) by default, and send only the hard cases to a reasoning model.</p>
<h3>Two things to keep in mind</h3>
<ul>
  <li><strong>The visible thoughts may not be the full story.</strong> Research shows that the written reasoning does not always match what really drove the answer. Treat it as a helpful hint, not as proof.</li>
  <li><strong>Some APIs hide or summarize the thinking.</strong> With Ollama you can read every thinking token. With OpenAI's API you only get the count, so you may pay for thousands of tokens you cannot read.</li>
</ul>
<h3>Try it yourself</h3>
<ol>
  <li>In section 4, change <code>random.seed(0)</code> to another number, or make the numbers bigger (<code>random.randint(100, 999)</code> for both). How do the four rows change?</li>
  <li>Run <code>ask("What is 876 * 64?", max_tokens=200)</code>. What are <code>answer</code> and <code>finish</code>? Why?</li>
  <li>In section 3, use 8 attempts instead of 4 and the word “bookkeeper”. Do you get any advantage that is not 0?</li>
  <li>Run section 4 with <code>"qwen3, step by step": dict(system=STEPS, think=False)</code> added. Is thinking off + a CoT prompt as good as thinking on?</li>
</ol>
<p>When you are done, you can remove the model with <code>ollama rm qwen3:1.7b</code>.</p>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Reasoning models write <strong>thinking tokens</strong> before the final answer, like scratch paper, which gives them more computation for hard problems.</li>
  <li>CoT <em>prompting</em> is a trick for normal models; reasoning models have CoT <em>trained in</em> and check their own work.</li>
  <li>They are trained with <strong>RL on verifiable rewards</strong>: a program checks the answer, and attempts that beat their group (GRPO) become more likely.</li>
  <li><strong>Test-time compute:</strong> more thinking often means better answers on hard tasks (qwen3: 2/6 → 6/6), but far more tokens and time (about 200×).</li>
  <li>With the OpenAI API on Ollama: read the thinking in <code>reasoning</code>, switch it off with <code>reasoning_effort="none"</code>, count it in <code>usage.completion_tokens</code>, and check <code>finish_reason</code>.</li>
  <li>Use them for math, code and planning; use a normal model, or a CoT prompt, for simple, fast or high-volume tasks.</li>
</ul>
</section>
