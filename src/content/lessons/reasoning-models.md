---
title: "Reasoning Models: LLMs That \"Think\" Before They Answer"
description: "How reasoning models differ from normal LLMs, how they are trained with reinforcement learning, and when the extra thinking is worth the cost."
date: 2026-12-11
topic: "LLM Basics"
num: 5
tags:
  - "LLM Basics"
readingTime: 15
intro: "Since 2024, a new kind of LLM has appeared: <strong>reasoning models</strong>, such as OpenAI o1 and DeepSeek-R1. Before they answer, they write a long chain of thoughts. This makes them much better at math, code and planning, but also slower and more expensive. This lesson explains how they work and when to use them."
objectives:
  - "Explain what a reasoning model does differently from a normal model."
  - "Describe how reasoning models are trained with reinforcement learning."
  - "Explain the idea of test-time compute."
  - "Decide when a reasoning model is worth the extra cost."
quiz:
  - question: "What does a reasoning model do before it writes the final answer?"
    options:
      - "It searches the internet"
      - "It writes thinking tokens to work through the problem"
      - "It asks the user for more details"
      - "It runs a smaller model first"
    answer: 1
    explanation: "Reasoning models write a chain of thoughts first, which gives them more computation for hard problems."
  - question: "What is the difference between CoT prompting and a reasoning model?"
    options:
      - "There is no difference"
      - "CoT prompting asks a normal model to think step by step; a reasoning model has this behavior trained in"
      - "CoT prompting only works for images"
      - "Reasoning models cannot think step by step"
    answer: 1
    explanation: "CoT prompting is a prompt trick. Reasoning models are trained, often with RL, to produce long and careful thinking."
  - question: "What kind of reward is mainly used to train reasoning models?"
    options:
      - "How long the answer is"
      - "Verifiable rewards, like a correct math answer or passing code tests"
      - "How many emojis the answer has"
      - "The number of users who asked the question"
    answer: 1
    explanation: "The reward is checked automatically: is the final answer correct, or do the tests pass?"
  - question: "What does \"test-time compute\" mean?"
    options:
      - "The time needed to run unit tests"
      - "Using more computation when the model answers, for example by thinking longer"
      - "Training the model on the test set"
      - "Making the model smaller"
    answer: 1
    explanation: "Reasoning models can trade extra time and tokens at answer time for higher accuracy on hard problems."
  - question: "Which task is the WORST fit for a reasoning model?"
    options:
      - "Fixing a hard bug in code"
      - "Solving a multi-step math problem"
      - "Extracting the date from 1 million short emails"
      - "Planning the steps of a complex agent task"
    answer: 2
    explanation: "A simple, high-volume task needs speed and low cost. Extra thinking adds cost without real benefit."
---

<section class="chapter" id="section-1">
<h2>1. Thinking in tokens</h2>
<p>Remember from LLM Basics - 2: an LLM does a fixed amount of work for each token. A normal model must start the answer right away, so it has very little "room" to work out a hard problem. If the first words of its answer are wrong, it usually keeps going in the wrong direction.</p>
<p>A reasoning model first writes <strong>thinking tokens</strong>: it breaks the problem into steps, tries ideas, checks its work, and fixes mistakes. Only then does it write the final answer. Every thinking token is extra computation that the model can use.</p>
</section>
<section class="chapter" id="section-2">
<h2>2. Chain-of-thought: from prompt trick to training</h2>
<p>In 2022, researchers found that simply asking a normal model to "think step by step", or showing examples with written steps, made it much better at math. This is called <strong>chain-of-thought (CoT) prompting</strong>. You will use it in Lesson 4.</p>
<p>Reasoning models take this idea further: the thinking is <strong>trained into the model</strong>, so it is longer, more careful and more reliable than a prompt trick.</p>
</section>
<section class="chapter" id="section-3">
<h2>3. How reasoning models are trained</h2>
<p>The key method is <strong>reinforcement learning with verifiable rewards</strong>. It builds on the preference tuning from LLM Basics - 3, but the reward does not come from people:</p>
<ol>
  <li>Give the model a problem whose answer can be checked automatically: a math problem with a known answer, or a coding task with tests.</li>
  <li>Let the model write many attempts, each with its own thinking.</li>
  <li>Give a reward to the attempts with the correct answer (or passing tests).</li>
  <li>Update the model so that the thinking that led to correct answers becomes more likely.</li>
</ol>
<p>DeepSeek-R1 (2025) showed that with this kind of training, the model learns by itself to write longer thoughts, check its work, and go back when it finds a mistake. Nobody wrote those behaviors as rules. DeepSeek used an RL method called <strong>GRPO</strong>, which compares a group of attempts for the same problem instead of training a separate value model.</p>
<p>CV comparison: this is like training a detector where the only signal is "did the final box match the ground truth?", and the model must discover the useful intermediate steps by itself.</p>
</section>
<section class="chapter" id="section-4">
<h2>4. Test-time compute</h2>
<p>Before reasoning models, the main way to get a smarter model was to make it bigger and train it longer (<em>train-time compute</em>). Reasoning models add a second way: let the model <strong>think longer when it answers</strong> (<em>test-time compute</em>). On hard problems, more thinking tokens often means higher accuracy.</p>
<p>Many APIs let you control this, for example with a "reasoning effort" setting (low / medium / high) or a "thinking budget" in tokens. But thinking is not free: 2,000 thinking tokens for a 100-token answer means you pay for about 2,100 output tokens.</p>
<p class="note">Thinking tokens are usually <strong>billed as output tokens</strong>, even when the API hides them from you. They also use space in the context window.</p>
</section>
<section class="chapter" id="section-5">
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
<p>On easy tasks, reasoning models can "overthink": they spend many tokens and sometimes get worse, not better. A common design is to use a fast normal model by default and send only the hard cases to a reasoning model.</p>
<h3>Two things to keep in mind</h3>
<ul>
  <li><strong>The visible thoughts may not be the full story.</strong> Research shows that the written reasoning does not always match what really drove the answer. Treat it as a helpful hint, not as proof.</li>
  <li><strong>Some APIs hide or summarize the thinking.</strong> You may pay for thousands of tokens you cannot read.</li>
</ul>
</section>
<section class="chapter" id="section-6">
<h2>Key takeaways</h2>
<ul>
  <li>Reasoning models write <strong>thinking tokens</strong> before the final answer, which gives them more computation for hard problems.</li>
  <li>CoT <em>prompting</em> is a trick for normal models; reasoning models have CoT <em>trained in</em>.</li>
  <li>They are trained with <strong>RL on verifiable rewards</strong> (correct math answers, passing tests).</li>
  <li><strong>Test-time compute:</strong> more thinking often means better answers on hard tasks, but more cost and delay.</li>
  <li>Use them for math, code and planning; use a normal model for simple, fast or high-volume tasks.</li>
</ul>
</section>
