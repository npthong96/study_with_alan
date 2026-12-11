---
title: "The Training Steps: Pretraining → SFT → RLHF/DPO"
description: "How an LLM goes from a text predictor to a helpful assistant: pretraining, supervised fine-tuning, and preference tuning with RLHF or DPO."
date: 2026-12-11
topic: "LLM Basics"
num: 3
tags:
  - "LLM Basics"
readingTime: 15
intro: "A chat model like ChatGPT or Claude is not trained in one go. It is built in steps. First it learns language from a huge amount of text. Then it learns to follow instructions. Finally it learns which answers people prefer. This lesson walks through each step."
objectives:
  - "Name the three main training steps and what each one adds."
  - "Explain the difference between a base model and a chat (instruct) model."
  - "Describe how RLHF uses a reward model and reinforcement learning."
  - "Explain why DPO is simpler than RLHF."
quiz:
  - question: "What does a base model (after pretraining only) usually do with a question?"
    options:
      - "It always answers it politely"
      - "It continues the text, for example by writing more questions"
      - "It refuses to answer"
      - "It asks a human for help"
    answer: 1
    explanation: "A base model only learned to predict the next token, so it continues the text in a likely way. It has not learned to act as an assistant."
  - question: "In SFT, the loss is usually computed on which tokens?"
    options:
      - "Only the user's tokens"
      - "Only the assistant's answer tokens"
      - "Only the first token"
      - "No tokens; SFT has no loss"
    answer: 1
    explanation: "SFT teaches the model to write good answers, so the loss is usually on the answer tokens only."
  - question: "Why does RLHF use a KL penalty?"
    options:
      - "To make training faster"
      - "To keep the model close to the SFT model, so it does not exploit the reward model"
      - "To make answers longer"
      - "To remove the need for human data"
    answer: 1
    explanation: "Without it, the model can drift and find strange text that tricks the reward model into giving high scores."
  - question: "What is the main advantage of DPO over RLHF?"
    options:
      - "It does not need any preference data"
      - "It needs no separate reward model and no RL loop"
      - "It makes the model bigger"
      - "It replaces pretraining"
    answer: 1
    explanation: "DPO trains directly on chosen/rejected pairs with a simple loss, so it is much simpler to run than RLHF."
  - question: "You want a model for a chatbot. Which version should you usually download?"
    options:
      - "The base version, like Llama-3.1-8B"
      - "The Instruct version, like Llama-3.1-8B-Instruct"
      - "Either one, they behave the same"
      - "Only the tokenizer"
    answer: 1
    explanation: "The Instruct version went through SFT and preference tuning, so it follows instructions and uses the chat format."
references:
  - "Ouyang et al. (2022). <a href=\"https://arxiv.org/abs/2203.02155\">Training language models to follow instructions with human feedback</a>. InstructGPT, the classic RLHF paper."
  - "Rafailov et al. (2023). <a href=\"https://arxiv.org/abs/2305.18290\">Direct Preference Optimization: Your Language Model is Secretly a Reward Model</a>. The DPO paper."
  - "Touvron et al. (2023). <a href=\"https://arxiv.org/abs/2307.09288\">Llama 2: Open Foundation and Fine-Tuned Chat Models</a>. A detailed public report of pretraining, SFT and RLHF."
  - "Lambert et al. (2022). <a href=\"https://huggingface.co/blog/rlhf\">Illustrating Reinforcement Learning from Human Feedback</a>. Hugging Face blog."
---

      <section class="chapter" id="section-1">
      <h2>1. The big picture</h2>
      <figure class="figure">
        <svg id="steps" viewBox="0 0 660 200" role="img" aria-labelledby="steps-title">
          <title id="steps-title">Three training steps in order: pretraining makes a base model, SFT makes an instruct model, preference tuning makes a chat model.</title>
          <style>
            #steps .b { fill: var(--accent-soft); stroke: var(--accent); }
            #steps .h { font: 700 15px sans-serif; fill: var(--accent); text-anchor: middle; }
            #steps .t { font: 13px sans-serif; fill: var(--text); text-anchor: middle; }
            #steps .l { font: 12px sans-serif; fill: var(--muted); text-anchor: middle; }
            #steps .a { stroke: var(--accent); stroke-width: 2; marker-end: url(#steps-arrow); }
          </style>
          <defs><marker id="steps-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" /></marker></defs>
          <rect class="b" x="10" y="20" width="190" height="110" rx="6" />
          <text class="h" x="105" y="48">1. Pretraining</text>
          <text class="t" x="105" y="74">Predict the next token</text>
          <text class="t" x="105" y="94">on trillions of tokens</text>
          <text class="l" x="105" y="118">most of the compute</text>
          <line class="a" x1="204" y1="75" x2="232" y2="75" />
          <rect class="b" x="236" y="20" width="190" height="110" rx="6" />
          <text class="h" x="331" y="48">2. SFT</text>
          <text class="t" x="331" y="74">Learn from examples of</text>
          <text class="t" x="331" y="94">instruction → good answer</text>
          <text class="l" x="331" y="118">small, high-quality data</text>
          <line class="a" x1="430" y1="75" x2="458" y2="75" />
          <rect class="b" x="462" y="20" width="190" height="110" rx="6" />
          <text class="h" x="557" y="48">3. Preference tuning</text>
          <text class="t" x="557" y="74">RLHF or DPO: learn which</text>
          <text class="t" x="557" y="94">answer people prefer</text>
          <text class="l" x="557" y="118">pairs: better vs. worse</text>
          <text class="l" x="105" y="160">→ base model</text>
          <text class="l" x="331" y="160">→ instruct model</text>
          <text class="l" x="557" y="160">→ chat model</text>
          <text class="l" x="330" y="190">Each step starts from the model made by the step before it.</text>
        </svg>
        <figcaption>Figure 1. The three main training steps.</figcaption>
      </figure>
      <p>If you work in Computer Vision, this should feel familiar. Pretraining is like training a backbone on a huge dataset (ImageNet, or self-supervised learning). SFT is like fine-tuning that backbone on your own labeled detection data. Preference tuning has no common CV version, and it is the newest idea here.</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Pretraining: learn the language</h2>
      <p>In pretraining, the model reads a huge amount of text (web pages, books, code, papers) and learns one task: <strong>predict the next token</strong>. You saw this task in LLM Basics - 2. Modern models train on many trillions of tokens. For example, Meta trained Llama 3 on more than 15 trillion tokens.</p>
      <p>No labels are needed, because the text itself is the answer. This step uses most of the total compute and can cost millions of dollars.</p>
      <p>The result is a <strong>base model</strong>. It knows a lot about language and the world, but it only <em>continues text</em>. It does not know that it should answer you. Try the demo below to see the difference.</p>
      <details class="lab">
        <summary>Interactive lab — same prompt, three models</summary>
      <div class="demo" id="stage-demo">
        <p class="stat" style="margin:0">Prompt: <strong>"What is the capital of France?"</strong> Choose a model:</p>
        <div class="demo-row" role="group" aria-label="Choose a model">
          <button class="btn secondary" type="button" data-stage="0">Base model</button>
          <button class="btn secondary" type="button" data-stage="1">After SFT</button>
          <button class="btn secondary" type="button" data-stage="2">After preference tuning</button>
        </div>
        <pre class="output" id="stage-output" aria-live="polite"></pre>
        <p class="stat" id="stage-note"></p>
      </div>
      </details>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. SFT: learn to follow instructions</h2>
      <p><strong>Supervised fine-tuning (SFT)</strong> trains the base model on examples of good conversations. Each example has an instruction and a good answer, often written or checked by people:</p>
      <pre class="output">&lt;user&gt; Summarize this email in one sentence: ...
&lt;assistant&gt; The meeting moved to Friday at 3 pm.</pre>
      <p>The task is still next-token prediction, but now only on the assistant's part. The loss is usually computed only on the answer tokens, not on the user's tokens. SFT data is much smaller than pretraining data (often thousands to a few million examples), but quality matters a lot.</p>
      <p>The special markers like <code>&lt;user&gt;</code> and <code>&lt;assistant&gt;</code> are called the <strong>chat template</strong>. Each model family has its own template. If you use the wrong one, the model behaves badly.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Preference tuning: learn what people prefer</h2>
      <p>After SFT the model follows instructions, but it may still give answers that are too long, unsafe, rude, or simply worse than they could be. It is hard to <em>write</em> the perfect answer, but it is easy for a person to <em>compare</em> two answers and pick the better one. Preference tuning uses this.</p>
      <h3>RLHF: Reinforcement Learning from Human Feedback</h3>
      <ol>
        <li>The model writes two or more answers to the same prompt. People pick the best one.</li>
        <li>A <strong>reward model</strong> is trained on these choices. It learns to give a score to any answer.</li>
        <li>The LLM is trained with reinforcement learning (usually <strong>PPO</strong>) to write answers that get a high score.</li>
        <li>A penalty (called a <strong>KL penalty</strong>) keeps the model close to the SFT model, so it does not "cheat" the reward model with strange text.</li>
      </ol>
      <p>RLHF made InstructGPT and ChatGPT possible, but it is complex: you need a reward model, an RL loop, and careful tuning.</p>
      <h3>DPO: Direct Preference Optimization</h3>
      <p>DPO (2023) gets a similar result with a much simpler method. It skips the reward model and the RL loop. It trains directly on pairs of (<em>chosen</em> answer, <em>rejected</em> answer) with a simple loss: make the chosen answer more likely and the rejected answer less likely, compared with a frozen copy of the SFT model (the <em>reference model</em>).</p>
      <p>The loss for one pair is:</p>
      <p class="note" style="text-align:center"><code>loss = −log σ( β × (Δ<sub>chosen</sub> − Δ<sub>rejected</sub>) )</code></p>
      <p>Here Δ is how much the model's log-probability of an answer went up compared with the reference model, σ is the sigmoid function, and β controls how far the model may move from the reference. Play with the numbers:</p>
      <details class="lab">
        <summary>Interactive lab — DPO loss calculator</summary>
      <div class="demo" id="dpo-demo">
        <div class="calc-grid">
          <label>Δ chosen: <output id="dpo-c-out"></output><input type="range" id="dpo-c" min="-5" max="5" step="0.5" value="0" /></label>
          <label>Δ rejected: <output id="dpo-r-out"></output><input type="range" id="dpo-r" min="-5" max="5" step="0.5" value="0" /></label>
          <label>β: <output id="dpo-b-out"></output><input type="range" id="dpo-b" min="0.05" max="1" step="0.05" value="0.1" /></label>
        </div>
        <p class="result" id="dpo-result" aria-live="polite"></p>
        <p class="stat" id="dpo-hint"></p>
      </div>
      </details>
      <h3>Other methods you will see</h3>
      <ul>
        <li><strong>RLAIF / Constitutional AI:</strong> an AI model, guided by written rules, makes the preference choices instead of people.</li>
        <li><strong>RL with verifiable rewards:</strong> for math or code, the reward is simply "is the answer correct?" or "do the tests pass?". This is how reasoning models are trained. You will see it in LLM Basics - 5.</li>
      </ul>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Summary table</h2>
      <table>
        <thead><tr><th>Step</th><th>Data</th><th>What the model learns</th><th>Result</th></tr></thead>
        <tbody>
          <tr><td>Pretraining</td><td>Trillions of tokens of raw text, no labels</td><td>Language, facts, code, patterns</td><td>Base model</td></tr>
          <tr><td>SFT</td><td>Instruction → answer examples</td><td>The chat format and how to follow instructions</td><td>Instruct model</td></tr>
          <tr><td>RLHF / DPO</td><td>Pairs: better vs. worse answer</td><td>Which answers people prefer: helpful, honest, safe</td><td>Chat model</td></tr>
        </tbody>
      </table>
      <p>On sites like Hugging Face you often see two versions of an open model, for example <code>Llama-3.1-8B</code> (base) and <code>Llama-3.1-8B-Instruct</code> (after SFT and preference tuning). For a chatbot or an agent you almost always want the <em>Instruct</em> version. The base version is useful if you want to do your own fine-tuning.</p>
      </section>
      <section class="chapter" id="section-6">
      <h2>Key takeaways</h2>
      <ul>
        <li>LLMs are trained in steps: <strong>pretraining → SFT → preference tuning</strong>.</li>
        <li>Pretraining uses huge unlabeled text and makes a <strong>base model</strong> that only continues text.</li>
        <li><strong>SFT</strong> teaches the chat format and instruction following from good examples.</li>
        <li><strong>RLHF</strong> trains a reward model from human choices, then uses RL (PPO) with a KL penalty.</li>
        <li><strong>DPO</strong> learns directly from chosen/rejected pairs, with no reward model and no RL loop.</li>
      </ul>
      </section>
<script>
// ---- Demo 1: same prompt, three models (pre-written examples) ----
const stageOutputs = [
  {
    text: "What is the capital of Germany?\nWhat is the capital of Italy?\nWhat is the capital of Spain?\n...",
    note: "The base model continues the text. On the web, a question like this is often part of a quiz list, so it writes more questions.",
  },
  {
    text: "The capital of France is Paris.",
    note: "After SFT, the model knows it should answer the user. The answer is correct but very short.",
  },
  {
    text: "The capital of France is Paris. It is also the country's largest city, known for the Eiffel Tower and the Louvre museum.",
    note: "After preference tuning, the model gives the kind of answer people rated higher: correct, clear and a bit more helpful.",
  },
];
const stageButtons = document.querySelectorAll("[data-stage]");
function showStage(i) {
  document.getElementById("stage-output").textContent = stageOutputs[i].text;
  document.getElementById("stage-note").textContent = stageOutputs[i].note + " (These are example outputs written for this lesson, not from a real model.)";
  stageButtons.forEach((b, j) => {
    b.classList.toggle("secondary", j !== i);
    b.setAttribute("aria-pressed", j === i);
  });
}
stageButtons.forEach((b) => b.addEventListener("click", () => showStage(Number(b.dataset.stage))));
showStage(0);
// ---- Demo 2: DPO loss calculator ----
const dpo = ["c", "r", "b"].map((k) => document.getElementById(`dpo-${k}`));
function renderDpo() {
  const [c, r, b] = dpo.map((el) => Number(el.value));
  dpo.forEach((el) => (document.getElementById(`${el.id}-out`).textContent = el.value));
  const margin = b * (c - r);
  const loss = Math.log1p(Math.exp(-margin)); // = -log(sigmoid(margin))
  document.getElementById("dpo-result").textContent = `margin = ${margin.toFixed(2)} → loss = ${loss.toFixed(3)}`;
  document.getElementById("dpo-hint").textContent =
    c > r ? "The chosen answer gained more than the rejected one, so the loss is below log 2 ≈ 0.693. Good direction."
    : c < r ? "The rejected answer gained more than the chosen one. The loss is high, so training will push the other way."
    : "No difference yet: the loss is log 2 ≈ 0.693, the starting point.";
}
dpo.forEach((el) => el.addEventListener("input", renderDpo));
renderDpo();
</script>
