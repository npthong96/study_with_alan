---
title: "Reading Log-probabilities to Measure Confidence"
description: "What log-probabilities are, how to get them from an API, how to use them as confidence scores, and where they mislead."
date: 2026-12-11
topic: "LLM Basics"
num: 10
tags:
  - "LLM Basics"
readingTime: 15
intro: "Every token the model writes was chosen with some probability. Many APIs can return these numbers as <strong>log-probabilities</strong> (logprobs). They let you see how sure the model was, token by token. Used carefully, they work like the confidence scores you know from object detection."
objectives:
  - "Convert between log-probabilities and probabilities."
  - "Compute the probability, average logprob and perplexity of a sequence."
  - "Use logprobs for classification confidence and to find uncertain parts."
  - "Explain the limits: calibration and many ways to say the same thing."
quiz:
  - question: "A token has logprob 0. What is its probability?"
    options:
      - "0"
      - "0.5"
      - "1"
      - "It cannot be known"
    answer: 2
    explanation: "e^0 = 1, so logprob 0 means the model was certain."
  - question: "How do you get the log probability of a whole answer?"
    options:
      - "Multiply the logprobs"
      - "Add the logprobs of all its tokens"
      - "Take the largest logprob"
      - "Take the first token's logprob"
    answer: 1
    explanation: "Probabilities multiply, so their logs add."
  - question: "Why compare answers by average logprob instead of the sum?"
    options:
      - "The sum is always positive"
      - "Longer answers get lower sums just because they are longer"
      - "The average is faster to compute"
      - "APIs only return averages"
    answer: 1
    explanation: "Each extra token adds a negative number, so the sum punishes length. The average is fairer."
  - question: "You use the probability of \"Yes\" as a confidence score. What should you do before choosing a threshold?"
    options:
      - "Nothing, 0.5 always works"
      - "Check calibration on your own labeled data, like you would for a detector"
      - "Raise the temperature"
      - "Use a longer prompt"
    answer: 1
    explanation: "Post-trained models can be over-confident. Measure how scores relate to real accuracy first."
  - question: "Why can a model look unsure even when it knows the fact?"
    options:
      - "Because it is broken"
      - "Because probability is split across different wordings of the same answer"
      - "Because logprobs are random"
      - "Because the tokenizer is wrong"
    answer: 1
    explanation: "\"1889\", \"in 1889\" and \"the year 1889\" share the probability. Grouping by meaning (semantic entropy) helps."
references:
  - "OpenAI Cookbook. <a href=\"https://cookbook.openai.com/examples/using_logprobs\">Using logprobs</a>."
  - "Guo et al. (2017). <a href=\"https://arxiv.org/abs/1706.04599\">On Calibration of Modern Neural Networks</a>. Temperature scaling."
  - "Kadavath et al. (2022). <a href=\"https://arxiv.org/abs/2207.05221\">Language Models (Mostly) Know What They Know</a>."
  - "Kuhn, Gal &amp; Farquhar (2023). <a href=\"https://arxiv.org/abs/2302.09664\">Semantic Uncertainty</a>. Semantic entropy."
  - "OpenAI (2023). <a href=\"https://arxiv.org/abs/2303.08774\">GPT-4 Technical Report</a>. Shows calibration before and after post-training."
---

      <section class="chapter" id="section-1">
      <h2>1. What is a log-probability?</h2>
      <p>A logprob is simply the natural log of a probability: <code>logprob = ln(p)</code>, and back: <code>p = e<sup>logprob</sup></code>.</p>
      <ul>
        <li>p = 1 (certain) → logprob = 0</li>
        <li>p = 0.5 → logprob ≈ −0.69</li>
        <li>p = 0.1 → logprob ≈ −2.30</li>
      </ul>
      <p>So logprobs are always 0 or negative, and closer to 0 means more confident. Why use logs? Because the probability of a whole sentence is the <em>product</em> of its token probabilities, which quickly becomes a tiny number. With logs we can simply <em>add</em>:</p>
      <p class="note" style="text-align:center"><code>log p(sentence) = logprob(token 1) + logprob(token 2) + … + logprob(token n)</code></p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Getting logprobs</h2>
      <p>OpenAI-style APIs return them when you ask (<code>logprobs=True</code>), and can also return the top alternatives at each position (<code>top_logprobs</code>, for example 5). Local tools like llama.cpp and vLLM support this too. Not every API returns logprobs, so check before you design around them.</p>
<pre class="output"><code>import math
<span></span>
resp = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Is this review positive? Answer Yes or No.\n\nGreat phone, battery lasts two days."}],
    max_tokens=1, logprobs=True, top_logprobs=2,
)
for alt in resp.choices[0].logprobs.content[0].top_logprobs:
    print(alt.token, round(math.exp(alt.logprob), 3))   # e.g. Yes 0.998, No 0.002</code></pre>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Seeing confidence token by token</h2>
      <p>The lab shows a pre-written answer with example logprobs for each token. Tokens below the threshold are marked. Notice where the uncertainty is: not in common words, but in the <em>facts</em>.</p>
      <details class="lab">
        <summary>Interactive lab — confidence heatmap</summary>
      <div class="demo" id="lp-demo">
        <p>Question: <strong>"When was the Eiffel Tower completed, and how tall is it?"</strong></p>
        <label>Mark tokens with probability below: <output id="lp-th-out"></output><input type="range" id="lp-th" min="0.1" max="0.99" step="0.01" value="0.6" style="width:100%" /></label>
        <div class="chips" id="lp-chips"></div>
        <p class="stat" id="lp-detail" aria-live="polite">Click a token to see its alternatives.</p>
        <p class="result" id="lp-stats"></p>
      </div>
      </details>
      <h3>Sequence scores</h3>
      <ul>
        <li><strong>Sum of logprobs:</strong> log probability of the whole answer. Longer answers always get lower sums, so do not compare answers of different lengths this way.</li>
        <li><strong>Average logprob:</strong> sum ÷ number of tokens. Fairer across lengths.</li>
        <li><strong>Perplexity:</strong> <code>e<sup>−average logprob</sup></code>. Roughly "how many choices the model was choosing between". 1 means fully sure.</li>
      </ul>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Useful applications</h2>
      <ul>
        <li><strong>Classification with confidence:</strong> ask for a one-token label (Yes/No, A/B/C) and read its probability. Send low-confidence cases to a person.</li>
        <li><strong>Find risky spans:</strong> highlight low-probability tokens in an answer, especially numbers and names, and verify them.</li>
        <li><strong>Rank candidates:</strong> score several possible answers by average logprob.</li>
        <li><strong>Autocomplete:</strong> only show a suggestion when the model is confident enough.</li>
      </ul>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Limits: confidence is not truth</h2>
      <p>CV comparison: a detector's score of 0.9 does not mean "90% of these boxes are correct" unless the model is <strong>calibrated</strong>. You have probably used temperature scaling or a precision–recall curve to choose a threshold. The same thinking applies here:</p>
      <ul>
        <li><strong>Calibration:</strong> base models are often fairly well calibrated, but post-training (RLHF) can make probabilities over-confident. Measure on your own labeled data before you trust a threshold.</li>
        <li><strong>Many ways to say one thing:</strong> "1889", "in 1889" and "the year 1889" split the probability between them. Each looks less sure, even if the model is sure about the fact. Researchers group answers by meaning to fix this (<em>semantic entropy</em>).</li>
        <li><strong>Confident mistakes:</strong> a model can give a wrong, well-known-sounding answer with high probability (LLM Basics - 8).</li>
      </ul>
      <details class="lab">
        <summary>Interactive lab — logprob ↔ probability converter</summary>
      <div class="demo" id="conv-demo">
        <div class="calc-grid">
          <label>Logprob <input type="number" id="cv-lp" step="0.01" max="0" value="-0.36" /></label>
          <label>Probability <input type="number" id="cv-p" step="0.01" min="0" max="1" value="0.70" /></label>
        </div>
        <p class="stat">Change either box; the other updates.</p>
      </div>
      </details>
      </section>
      <section class="chapter" id="section-6">
      <h2>Key takeaways</h2>
      <ul>
        <li><code>logprob = ln(p)</code>; 0 is certain, more negative is less sure.</li>
        <li>Add logprobs to score a sequence; use the average or perplexity to compare different lengths.</li>
        <li>Use them for classification confidence, risky-span detection and ranking.</li>
        <li>Like detector scores, they need <strong>calibration</strong> on your own data, and token probability is not the same as factual truth.</li>
      </ul>
      </section>
<script>
// ---- Demo 1: token heatmap (example numbers) ----
// [token, probability, alternatives]
const answer = [
  ["The", 0.97, []], [" Eiffel", 0.99, []], [" Tower", 0.99, []], [" was", 0.96, []], [" completed", 0.88, [[" finished", 0.08]]],
  [" in", 0.97, []], [" 18", 0.95, [[" 19", 0.03]]], ["89", 0.71, [["87", 0.15], ["88", 0.11]]], [" and", 0.83, [[".", 0.14]]],
  [" is", 0.79, [[" stands", 0.12]]], [" about", 0.58, [[" ", 0.27], [" roughly", 0.09]]], [" 330", 0.41, [[" 324", 0.33], [" 300", 0.18]]],
  [" metres", 0.66, [[" meters", 0.31]]], [" tall", 0.9, [[" high", 0.09]]], [".", 0.97, []],
];
const th = document.getElementById("lp-th");
function renderLp() {
  const t = Number(th.value);
  document.getElementById("lp-th-out").textContent = `${Math.round(t * 100)}%`;
  document.getElementById("lp-chips").innerHTML = answer.map(([tok, p], i) => {
    const low = p < t;
    return `<button type="button" class="chip lp${low ? " new" : ""}" data-i="${i}" style="--conf:${p}" title="p = ${p}">${tok.replace(/^ /, "␣")}<small>${Math.round(p * 100)}%</small></button>`;
  }).join("");
  const logs = answer.map(([, p]) => Math.log(p));
  const sum = logs.reduce((a, b) => a + b, 0), avg = sum / logs.length;
  const lows = answer.filter(([, p]) => p < t).length;
  document.getElementById("lp-stats").textContent =
    `Sum logprob ${sum.toFixed(2)} (sequence probability ${(Math.exp(sum) * 100).toFixed(1)}%) · average ${avg.toFixed(3)} · perplexity ${Math.exp(-avg).toFixed(2)} · ${lows} token(s) marked`;
}
document.getElementById("lp-chips").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-i]");
  if (!btn) return;
  const [tok, p, alts] = answer[Number(btn.dataset.i)];
  const altText = alts.length ? alts.map(([a, q]) => `"${a}" ${Math.round(q * 100)}%`).join(", ") : "none above 1%";
  document.getElementById("lp-detail").textContent =
    `"${tok}": p = ${p}, logprob = ${Math.log(p).toFixed(3)}. Alternatives: ${altText}.`;
});
th.addEventListener("input", renderLp);
renderLp();
// ---- Demo 2: converter ----
const cvLp = document.getElementById("cv-lp"), cvP = document.getElementById("cv-p");
cvLp.addEventListener("input", () => {
  const v = Math.min(0, Number(cvLp.value));
  if (Number.isFinite(v)) cvP.value = Math.exp(v).toFixed(4);
});
cvP.addEventListener("input", () => {
  const v = Number(cvP.value);
  if (v > 0 && v <= 1) cvLp.value = Math.log(v).toFixed(4);
});
</script>
