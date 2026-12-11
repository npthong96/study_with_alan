---
title: "From Logits to Sampling: Greedy, Temperature, Top-k, Top-p"
description: "How an LLM turns scores into the next token: softmax, greedy decoding, temperature, top-k and top-p sampling."
date: 2026-12-11
topic: "LLM Basics"
num: 6
tags:
  - "LLM Basics"
readingTime: 15
intro: "At every step, the model gives a score to every token in its vocabulary. How do we pick one? This choice is called <strong>decoding</strong> or <strong>sampling</strong>, and it changes the answer a lot: the same model can be boring, creative, or full of nonsense depending on a few settings."
objectives:
  - "Explain how logits become probabilities with softmax."
  - "Describe greedy decoding and its problems."
  - "Explain what temperature, top-k and top-p do."
  - "Choose sensible settings for different tasks."
quiz:
  - question: "What are logits?"
    options:
      - "The final text the model writes"
      - "The raw scores the model gives to every token before softmax"
      - "The number of tokens in the prompt"
      - "The model's training data"
    answer: 1
    explanation: "Logits are raw scores. Softmax turns them into probabilities that add up to 1."
  - question: "What happens when you lower the temperature (for example from 1.0 to 0.2)?"
    options:
      - "Unlikely tokens are chosen more often"
      - "The probabilities become sharper, so the top tokens are chosen more often"
      - "The model becomes faster"
      - "The context window grows"
    answer: 1
    explanation: "Dividing logits by a small T makes the gaps bigger, so the most likely tokens get even more probability."
  - question: "With top-p = 0.9, which tokens are kept?"
    options:
      - "Exactly 9 tokens"
      - "All tokens with probability above 0.9"
      - "The smallest group of top tokens whose probabilities add up to at least 0.9"
      - "Only the single top token"
    answer: 2
    explanation: "Top-p keeps the 'nucleus': as few top tokens as needed to reach 90% of the probability."
  - question: "Why can greedy decoding be a problem for long text?"
    options:
      - "It is too random"
      - "It can become dull and repeat itself in loops"
      - "It cannot produce any text"
      - "It always uses top-k = 1000"
    answer: 1
    explanation: "Always taking the single best token can lead to repetitive, boring text."
  - question: "You need a model to extract dates into JSON. Which temperature is the best start?"
    options:
      - "0"
      - "0.9"
      - "1.5"
      - "2.0"
    answer: 0
    explanation: "For extraction and structured output you want the most likely, consistent answer, so start with temperature 0."
references:
  - "Holtzman et al. (2019). <a href=\"https://arxiv.org/abs/1904.09751\">The Curious Case of Neural Text Degeneration</a>. Introduces top-p (nucleus) sampling."
  - "Fan, Lewis &amp; Dauphin (2018). <a href=\"https://arxiv.org/abs/1805.04833\">Hierarchical Neural Story Generation</a>. Uses top-k sampling."
  - "Nguyen et al. (2024). <a href=\"https://arxiv.org/abs/2407.01082\">Turning Up the Heat: Min-p Sampling for Creative and Coherent LLM Outputs</a>."
  - "von Platen (2020). <a href=\"https://huggingface.co/blog/how-to-generate\">How to generate text: using different decoding methods</a>. Hugging Face blog."
---

<section class="chapter" id="section-1">
<h2>1. From logits to probabilities</h2>
<p>The last layer of the model outputs one number for every token in the vocabulary. These raw scores are called <strong>logits</strong>. A higher logit means the model likes that token more. To turn logits into probabilities, we use <strong>softmax</strong>:</p>
<p class="note" style="text-align:center"><code>p(token) = e<sup>logit</sup> / sum of e<sup>logit</sup> over all tokens</code></p>
<p>Now every token has a probability, and they add up to 1. For example, after "The cat sat on the", the model might give "mat" 41%, "floor" 22%, "sofa" 15% and so on. The <em>decoding strategy</em> decides which token we actually take.</p>
</section>
<section class="chapter" id="section-2">
<h2>2. Greedy decoding</h2>
<p>The simplest strategy: always take the token with the highest probability. This is <strong>greedy decoding</strong>.</p>
<ul>
  <li><strong>Good:</strong> it is deterministic (same input → same output, mostly; see LLM Basics - 9) and often fine for short factual answers or classification.</li>
  <li><strong>Bad:</strong> for long text it often becomes dull and <em>repetitive</em>, and it can get stuck in loops like "I think that I think that I think…". The single best token at each step does not always give the best text overall.</li>
</ul>
</section>
<section class="chapter" id="section-3">
<h2>3. Temperature</h2>
<p>Instead of always taking the top token, we can <strong>sample</strong>: pick a token at random, following the probabilities. <strong>Temperature</strong> (T) changes how sharp the probabilities are. We divide every logit by T before the softmax:</p>
<p class="note" style="text-align:center"><code>p(token) = softmax(logit / T)</code></p>
<ul>
  <li><strong>T &lt; 1</strong> (for example 0.2): the gaps between logits grow, so the top token gets even more probability. Output is safer and more predictable.</li>
  <li><strong>T = 1</strong>: the model's own probabilities.</li>
  <li><strong>T &gt; 1</strong> (for example 1.5): the probabilities become flatter, so unlikely tokens get chosen more often. Output is more varied, but also more likely to go wrong.</li>
  <li><strong>T → 0</strong> becomes greedy decoding. Many APIs treat <code>temperature=0</code> as greedy.</li>
</ul>
</section>
<section class="chapter" id="section-4">
<h2>4. Top-k and top-p</h2>
<p>Even with a good temperature, there are thousands of very unlikely tokens. Together they still have some probability, and picking one of them can ruin a sentence. Two methods cut off this "long tail":</p>
<ul>
  <li><strong>Top-k:</strong> keep only the <em>k</em> most likely tokens, set the rest to 0, and renormalize. Simple, but a fixed <em>k</em> is too small when many words fit, and too big when only one word fits.</li>
  <li><strong>Top-p</strong> (also called <em>nucleus sampling</em>): keep the smallest group of top tokens whose probabilities add up to at least <em>p</em> (for example 0.9). When the model is sure, this group is small; when it is unsure, the group is large. This adapts to the situation.</li>
</ul>
<p>Try all three settings below. The bars show the final probabilities after temperature, top-k and top-p. Grey bars are cut off.</p>
<details class="lab">
  <summary>Interactive lab — sampling playground</summary>
<div class="demo" id="samp-demo">
  <p>Context: <strong>"The cat sat on the …"</strong> (example logits, not from a real model)</p>
  <div class="calc-grid">
    <label>Temperature: <output id="s-t-out"></output><input type="range" id="s-t" min="0" max="2" step="0.05" value="1" /></label>
    <label>Top-k: <output id="s-k-out"></output><input type="range" id="s-k" min="1" max="8" step="1" value="8" /></label>
    <label>Top-p: <output id="s-p-out"></output><input type="range" id="s-p" min="0.05" max="1" step="0.05" value="1" /></label>
  </div>
  <div class="bars" id="s-bars"></div>
  <div class="demo-row">
    <button class="btn" type="button" id="s-sample">Sample 50 times</button>
    <span class="stat" id="s-info" aria-live="polite"></span>
  </div>
</div>
</details>
<h3>Other settings you will see</h3>
<ul>
  <li><strong>Min-p:</strong> keep tokens whose probability is at least a fraction of the top token's probability. It is a newer alternative to top-p, available in tools like llama.cpp and vLLM.</li>
  <li><strong>Repetition, frequency and presence penalties:</strong> lower the scores of tokens that already appeared, to reduce repeating.</li>
</ul>
<p>In practice, the order of these steps can differ between libraries, so results with the same numbers may differ slightly between tools.</p>
</section>
<section class="chapter" id="section-5">
<h2>5. Which settings should you use?</h2>
<table>
  <thead><tr><th>Task</th><th>Suggested start</th></tr></thead>
  <tbody>
    <tr><td>Extraction, classification, JSON</td><td>Temperature 0 (or very low)</td></tr>
    <tr><td>Factual Q&amp;A, code</td><td>Temperature 0–0.3</td></tr>
    <tr><td>General chat</td><td>Temperature 0.7, top-p 0.9–1</td></tr>
    <tr><td>Brainstorming, stories</td><td>Temperature 0.9–1.2, top-p 0.9–0.95</td></tr>
  </tbody>
</table>
<p>A common tip from API providers: change <em>either</em> temperature <em>or</em> top-p, not both at once, so you know which one caused a change. Also note that some reasoning models only allow their default settings.</p>
</section>
<section class="chapter" id="section-6">
<h2>Key takeaways</h2>
<ul>
  <li>The model outputs <strong>logits</strong>; softmax turns them into probabilities.</li>
  <li><strong>Greedy</strong> takes the top token: predictable, but can be dull and repetitive.</li>
  <li><strong>Temperature</strong> sharpens (T &lt; 1) or flattens (T &gt; 1) the probabilities. T = 0 means greedy.</li>
  <li><strong>Top-k</strong> keeps a fixed number of tokens; <strong>top-p</strong> keeps enough tokens to reach probability p.</li>
  <li>Use low temperature for facts and structure, higher for creative work.</li>
</ul>
</section>
<script>
// ---- Sampling playground ----
const words = ["mat", "floor", "sofa", "bed", "roof", "table", "moon", "banana"];
const logits = [3.2, 2.6, 2.2, 1.8, 1.0, 0.8, -0.5, -1.5];
const tIn = document.getElementById("s-t"), kIn = document.getElementById("s-k"), pIn = document.getElementById("s-p");
let counts = null;
function probabilities() {
  const T = Number(tIn.value), k = Number(kIn.value), p = Number(pIn.value);
  let probs;
  if (T === 0) {
    probs = logits.map((_, i) => (i === 0 ? 1 : 0)); // greedy
  } else {
    const scaled = logits.map((l) => l / T);
    const max = Math.max(...scaled);
    const exps = scaled.map((s) => Math.exp(s - max));
    const sum = exps.reduce((a, b) => a + b, 0);
    probs = exps.map((e) => e / sum);
  }
  // logits are already sorted from high to low, so index = rank
  const kept = probs.map((_, i) => i < k);
  let cum = 0;
  probs.forEach((pr, i) => {
    if (cum >= p - 1e-9) kept[i] = false;
    cum += pr;
  });
  const keptSum = probs.reduce((a, pr, i) => a + (kept[i] ? pr : 0), 0);
  return { before: probs, after: probs.map((pr, i) => (kept[i] ? pr / keptSum : 0)), kept };
}
function render() {
  document.getElementById("s-t-out").textContent = Number(tIn.value) === 0 ? "0 (greedy)" : tIn.value;
  document.getElementById("s-k-out").textContent = kIn.value;
  document.getElementById("s-p-out").textContent = pIn.value;
  const { after, kept } = probabilities();
  document.getElementById("s-bars").innerHTML = words.map((w, i) => `
    <div class="bar-row${kept[i] ? "" : " cut"}">
      <span class="bar-label">${w}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${(after[i] * 100).toFixed(1)}%"></span></span>
      <span class="bar-value">${(after[i] * 100).toFixed(1)}%${counts ? ` · ${counts[i]}×` : ""}</span>
    </div>`).join("");
  const n = kept.filter(Boolean).length;
  if (!counts) document.getElementById("s-info").textContent = `${n} token${n === 1 ? "" : "s"} can be chosen.`;
}
document.getElementById("s-sample").addEventListener("click", () => {
  const { after } = probabilities();
  counts = words.map(() => 0);
  for (let s = 0; s < 50; s++) {
    let r = Math.random(), pick = 0;
    for (let i = 0; i < after.length; i++) {
      if (after[i] > 0) { pick = i; if (r < after[i]) break; r -= after[i]; }
    }
    counts[pick]++;
  }
  const picks = words.map((w, i) => [w, counts[i]]).filter(([, c]) => c > 0).map(([w, c]) => `${w} ${c}`).join(", ");
  document.getElementById("s-info").textContent = `50 samples: ${picks}`;
  render();
});
[tIn, kIn, pIn].forEach((el) => el.addEventListener("input", () => { counts = null; render(); }));
render();
</script>
