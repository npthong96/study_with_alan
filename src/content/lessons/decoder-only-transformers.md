---
title: "Decoder-only Transformers and Causal Attention"
description: "How GPT-style decoder-only Transformers work, what causal attention is, and how they compare with ViT and DETR."
date: 2026-12-11
topic: "LLM Basics"
num: 2
tags:
  - "LLM Basics"
readingTime: 15
intro: "Almost every modern LLM (GPT, Llama, Qwen, Gemma…) uses the same design: a <strong>decoder-only Transformer</strong>. Its key trick is <strong>causal attention</strong>: each token can look back, but never forward. You already know attention from ViT and DETR, so this lesson focuses on what is different."
objectives:
  - "Describe the parts of a decoder-only Transformer."
  - "Explain causal attention and how the mask works."
  - "Explain why training is parallel but generation is one token at a time."
  - "Compare a decoder-only LLM with ViT and DETR."
quiz:
  - question: "What does causal attention allow a token to look at?"
    options:
      - "Every token in the text"
      - "Only itself and the tokens before it"
      - "Only the tokens after it"
      - "Only the first token"
    answer: 1
    explanation: "A causal mask hides all future tokens, so each token sees only itself and earlier tokens."
  - question: "How is the causal mask applied?"
    options:
      - "Future tokens are deleted from the input"
      - "The scores for future tokens are set to −∞ before the softmax"
      - "The attention weights are multiplied by 2"
      - "The model is trained twice"
    answer: 1
    explanation: "Setting a score to −∞ makes its softmax weight exactly 0, so the future has no effect."
  - question: "Why is training a decoder-only model efficient?"
    options:
      - "Because it needs human labels for every sentence"
      - "Because it only trains on the last token of each text"
      - "Because one forward pass predicts the next token at every position"
      - "Because it does not use attention"
    answer: 2
    explanation: "With the mask, every position learns to predict its next token in the same pass. A 6-token text gives 5 examples."
  - question: "Why is text generation slower than training per token?"
    options:
      - "Because the model must produce one token, add it to the input, and run again"
      - "Because the mask is removed during generation"
      - "Because generation uses a bigger model"
      - "Because the tokenizer is slow"
    answer: 0
    explanation: "Generation is autoregressive: each new token depends on the previous ones, so the steps cannot run in parallel."
  - question: "Which statement about DETR is correct?"
    options:
      - "DETR is a decoder-only model like GPT"
      - "DETR's decoder predicts boxes one by one, like an LLM writes tokens"
      - "DETR's decoder predicts all boxes in parallel, because a set of boxes has no natural order"
      - "DETR does not use attention"
    answer: 2
    explanation: "DETR is encoder–decoder, and its decoder outputs a set of boxes at once. LLMs write a sequence step by step."
references:
  - "Vaswani et al. (2017). <a href=\"https://arxiv.org/abs/1706.03762\">Attention Is All You Need</a>. The original Transformer."
  - "Radford et al. (2018). <a href=\"https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf\">Improving Language Understanding by Generative Pre-Training</a>. The first GPT."
  - "Dosovitskiy et al. (2020). <a href=\"https://arxiv.org/abs/2010.11929\">An Image is Worth 16x16 Words</a>. ViT."
  - "Carion et al. (2020). <a href=\"https://arxiv.org/abs/2005.12872\">End-to-End Object Detection with Transformers</a>. DETR."
  - "Karpathy. <a href=\"https://github.com/karpathy/nanoGPT\">nanoGPT</a>: a small, readable GPT in PyTorch. A good place to see the causal mask in code."
---

<section class="chapter" id="section-1">
<h2>1. Three kinds of Transformers</h2>
<p>The first Transformer (2017) had two parts: an <strong>encoder</strong> that reads the input and a <strong>decoder</strong> that writes the output. Later, people found that you can keep just one part:</p>
<table>
  <thead><tr><th>Type</th><th>Attention</th><th>Examples</th></tr></thead>
  <tbody>
    <tr><td>Encoder-only</td><td>Every token sees every token (bidirectional)</td><td>BERT, <strong>ViT</strong></td></tr>
    <tr><td>Encoder–decoder</td><td>Encoder is bidirectional; decoder also looks at the encoder (cross-attention)</td><td>Original Transformer, T5, <strong>DETR</strong></td></tr>
    <tr><td>Decoder-only</td><td>Each token sees only itself and earlier tokens (causal)</td><td>GPT, Llama, Qwen, Gemma</td></tr>
  </tbody>
</table>
<p>Decoder-only won for LLMs because it is simple and fits one task perfectly: <strong>predict the next token</strong>. Any text on the internet is training data for this task, and no labels are needed.</p>
</section>
<section class="chapter" id="section-2">
<h2>2. Inside a decoder-only model</h2>
<figure class="figure">
  <svg id="arch" viewBox="0 0 520 430" role="img" aria-labelledby="arch-title">
    <title id="arch-title">Tokens go through embeddings, then N repeated blocks of masked self-attention and MLP, then a final layer that gives next-token probabilities.</title>
    <style>
      #arch .b { fill: var(--accent-soft); stroke: var(--accent); }
      #arch .k { fill: var(--bg); stroke: var(--hover); stroke-dasharray: 6 4; }
      #arch .t { fill: var(--text); font: 14px system-ui, sans-serif; text-anchor: middle; }
      #arch .l { fill: var(--muted); font: 12px system-ui, sans-serif; }
      #arch .a { stroke: var(--accent); stroke-width: 2; marker-end: url(#arch-arrow); }
    </style>
    <defs><marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" /></marker></defs>
    <rect class="b" x="110" y="380" width="240" height="36" rx="6" /><text class="t" x="230" y="403">Token IDs: The · cat · sat</text>
    <line class="a" x1="230" y1="378" x2="230" y2="350" />
    <rect class="b" x="110" y="312" width="240" height="36" rx="6" /><text class="t" x="230" y="335">Token embedding + position</text>
    <line class="a" x1="230" y1="310" x2="230" y2="276" />
    <rect class="k" x="80" y="110" width="300" height="164" rx="10" />
    <text class="l" x="390" y="196">× N blocks</text>
    <text class="l" x="390" y="214">(e.g. 32)</text>
    <rect class="b" x="110" y="218" width="240" height="40" rx="6" /><text class="t" x="230" y="243">Masked self-attention</text>
    <line class="a" x1="230" y1="216" x2="230" y2="186" />
    <rect class="b" x="110" y="144" width="240" height="40" rx="6" /><text class="t" x="230" y="169">Feed-forward (MLP)</text>
    <text class="l" x="92" y="130">Each part has a residual connection + norm</text>
    <line class="a" x1="230" y1="108" x2="230" y2="78" />
    <rect class="b" x="110" y="40" width="240" height="36" rx="6" /><text class="t" x="230" y="63">Linear + softmax</text>
    <text class="t" x="230" y="24">Probabilities for the next token: "on" 41%, "down" 18%, …</text>
  </svg>
  <figcaption>Figure 1. A decoder-only Transformer. The probabilities are made-up examples.</figcaption>
</figure>
<p>If you know ViT, most of this looks familiar: embeddings, then a stack of blocks with self-attention and an MLP, with residual connections and normalization. There are only two real differences:</p>
<ol>
  <li>The self-attention is <strong>masked</strong> (causal). This is the topic of the next section.</li>
  <li>There is no cross-attention, because there is no encoder to look at.</li>
</ol>
</section>
<section class="chapter" id="section-3">
<h2>3. Causal attention</h2>
<p>In self-attention, each token makes a <em>query</em> and compares it with the <em>keys</em> of the other tokens. This gives a score for every pair. In a decoder-only model we add one rule:</p>
<p class="note"><strong>A token may only look at itself and the tokens before it.</strong> It may never look at future tokens.</p>
<p>Why? Because the model's job is to predict the next token. If it could see the future, it would just copy the answer and learn nothing.</p>
<h3>How the mask works</h3>
<p>Before the softmax, we set the score of every "future" pair to <code>−∞</code>. Since <code>e<sup>−∞</sup> = 0</code>, these pairs get an attention weight of exactly 0. Example for the 2nd token in a 3-token text:</p>
<table>
  <thead><tr><th></th><th>Token 1</th><th>Token 2 (itself)</th><th>Token 3 (future)</th></tr></thead>
  <tbody>
    <tr><td>Raw scores</td><td>2</td><td>1</td><td>3</td></tr>
    <tr><td>After mask</td><td>2</td><td>1</td><td>−∞</td></tr>
    <tr><td>After softmax</td><td>0.73</td><td>0.27</td><td>0</td></tr>
  </tbody>
</table>
<p>The mask is a lower-triangle matrix. Try it below. Click a token on the left to see which tokens it can look at. Then switch to "Bidirectional" to see how ViT or BERT attention works.</p>
<details class="lab">
  <summary>Interactive lab — explore the attention mask</summary>
<div class="demo" id="mask-demo">
  <label for="mask-text">Your sentence (words are used as tokens here)</label>
  <input type="text" id="mask-text" value="The cat sat on the mat" />
  <div class="demo-row" role="radiogroup" aria-label="Attention type">
    <label class="stat" style="font-weight:400;display:inline-flex;gap:6px;margin:0"><input type="radio" name="mask-mode" value="causal" checked /> Causal (GPT)</label>
    <label class="stat" style="font-weight:400;display:inline-flex;gap:6px;margin:0"><input type="radio" name="mask-mode" value="bi" /> Bidirectional (ViT / BERT)</label>
  </div>
  <div class="mask-wrap"><table class="mask" id="mask-table"></table></div>
  <p class="stat" id="mask-info" aria-live="polite"></p>
</div>
</details>
</section>
<section class="chapter" id="section-4">
<h2>4. Training is parallel, generation is not</h2>
<h3>Training: all positions at once</h3>
<p>Thanks to the mask, one forward pass gives a prediction at <strong>every position</strong>. For the text "The cat sat on the mat", the model learns all of these at the same time:</p>
<table>
  <thead><tr><th>The model sees…</th><th>…and must predict</th></tr></thead>
  <tbody>
    <tr><td>The</td><td>cat</td></tr>
    <tr><td>The cat</td><td>sat</td></tr>
    <tr><td>The cat sat</td><td>on</td></tr>
    <tr><td>The cat sat on</td><td>the</td></tr>
    <tr><td>The cat sat on the</td><td>mat</td></tr>
  </tbody>
</table>
<p>One sentence of 6 tokens gives 5 training examples. This makes training very efficient on GPUs. (This trick is called <em>teacher forcing</em>: the model always sees the true earlier tokens, not its own guesses.)</p>
<h3>Generation: one token at a time</h3>
<p>When the model writes, it does not know the future text. So it must work in a loop: predict one token, add it to the input, and run again. This is called <strong>autoregressive</strong> generation. Click the button to see the loop.</p>
<details class="lab">
  <summary>Interactive lab — generate one token at a time</summary>
<div class="demo" id="gen-demo">
  <div class="chips" id="gen-chips"></div>
  <div class="demo-row">
    <button class="btn" type="button" id="gen-step">Predict next token</button>
    <button class="btn secondary" type="button" id="gen-reset">Reset</button>
  </div>
  <p class="stat" id="gen-info" aria-live="polite"></p>
</div>
</details>
<p>This loop is why long answers are slow, and why the next lessons talk about the <strong>KV cache</strong>: a way to avoid recomputing the old tokens in every step.</p>
</section>
<section class="chapter" id="section-5">
<h2>5. Compare with ViT and DETR</h2>
<table>
  <thead><tr><th></th><th>ViT</th><th>DETR</th><th>Decoder-only LLM</th></tr></thead>
  <tbody>
    <tr><td>Input tokens</td><td>Image patches</td><td>CNN feature map (encoder) + object queries (decoder)</td><td>Text tokens</td></tr>
    <tr><td>Self-attention</td><td>Bidirectional</td><td>Bidirectional (also among object queries)</td><td><strong>Causal</strong></td></tr>
    <tr><td>Cross-attention</td><td>No</td><td>Yes: queries look at image features</td><td>No</td></tr>
    <tr><td>Output</td><td>One class (from the [CLS] token)</td><td>A <em>set</em> of boxes, all at once</td><td>A <em>sequence</em>, one token at a time</td></tr>
    <tr><td>Training signal</td><td>Labels</td><td>Hungarian matching to ground-truth boxes</td><td>Next token (no labels needed)</td></tr>
  </tbody>
</table>
<p>An interesting point: DETR has a "decoder", but it is <strong>not</strong> autoregressive. It predicts all boxes in parallel, because boxes have no natural order. Text has an order, so an LLM uses a causal mask and writes left to right.</p>
</section>
<section class="chapter" id="section-6">
<h2>Key takeaways</h2>
<ul>
  <li>Modern LLMs are <strong>decoder-only</strong> Transformers: embeddings → N blocks of masked self-attention + MLP → next-token probabilities.</li>
  <li><strong>Causal attention</strong> lets a token look only at itself and earlier tokens. It is done by setting future scores to −∞ before the softmax.</li>
  <li>Training is parallel: one pass predicts the next token at every position.</li>
  <li>Generation is <strong>autoregressive</strong>: one token per step, which makes it slow.</li>
  <li>ViT uses bidirectional attention; DETR's decoder predicts a set in parallel; an LLM predicts a sequence step by step.</li>
</ul>
</section>
<script>
// ---- Quiz data (the only quiz part a lesson provides) ----
function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
// ---- Demo 1: attention mask ----
const maskText = document.getElementById("mask-text");
const maskTable = document.getElementById("mask-table");
const maskInfo = document.getElementById("mask-info");
let selected = null;
function renderMask() {
  const tokens = maskText.value.trim().split(/\s+/).filter(Boolean).slice(0, 12);
  const causal = document.querySelector('input[name="mask-mode"]:checked').value === "causal";
  if (selected !== null && selected >= tokens.length) selected = null;
  const can = (q, k) => !causal || k <= q;
  const head = `<tr><th scope="col"><span class="stat">query ↓ / key →</span></th>${tokens.map((t) => `<th scope="col">${escapeHtml(t)}</th>`).join("")}</tr>`;
  const rows = tokens.map((t, q) => `<tr class="${q === selected ? "is-selected" : ""}">
    <th scope="row"><button type="button" class="mask-row" data-q="${q}" aria-pressed="${q === selected}">${escapeHtml(t)}</button></th>
    ${tokens.map((_, k) => can(q, k)
      ? `<td class="on" title="${escapeHtml(t)} can see ${escapeHtml(tokens[k])}">✓</td>`
      : `<td class="off" title="hidden (−∞)">·</td>`).join("")}
  </tr>`).join("");
  maskTable.innerHTML = `<caption class="stat">${causal ? "Causal mask: a lower triangle" : "No mask: every token sees every token"}</caption>${head}${rows}`;
  if (selected === null) {
    maskInfo.textContent = "Click a token in the left column.";
  } else {
    const seen = tokens.filter((_, k) => can(selected, k));
    maskInfo.textContent = `"${tokens[selected]}" can look at: ${seen.join(", ")} (${seen.length} of ${tokens.length} tokens).`;
  }
}
maskTable.addEventListener("click", (e) => {
  const btn = e.target.closest(".mask-row");
  if (!btn) return;
  selected = Number(btn.dataset.q);
  renderMask();
  maskTable.querySelector(`.mask-row[data-q="${selected}"]`).focus();
});
maskText.addEventListener("input", renderMask);
document.querySelectorAll('input[name="mask-mode"]').forEach((r) => r.addEventListener("change", renderMask));
renderMask();
// ---- Demo 2: autoregressive generation (pre-written example) ----
const prompt = ["The", "cat"];
const continuation = ["sat", "on", "the", "mat", "."];
const genChips = document.getElementById("gen-chips");
const genInfo = document.getElementById("gen-info");
const genBtn = document.getElementById("gen-step");
let generated = 0;
function renderGen(message) {
  const tokens = [...prompt, ...continuation.slice(0, generated)];
  genChips.innerHTML = tokens.map((t, i) => {
    const cls = i < prompt.length ? "chip" : i === tokens.length - 1 && generated > 0 ? "chip new" : "chip";
    return `<span class="${cls}">${escapeHtml(t)}</span>`;
  }).join("") + `<span class="chip" aria-hidden="true">?</span>`;
  genInfo.textContent = message;
  genBtn.disabled = generated >= continuation.length;
}
genBtn.addEventListener("click", () => {
  const input = [...prompt, ...continuation.slice(0, generated)].join(" ");
  const next = continuation[generated];
  generated += 1;
  renderGen(`Step ${generated}: the model reads "${input}" (${input.split(" ").length} tokens) → predicts "${next}". Then it runs again with one more token.`);
});
document.getElementById("gen-reset").addEventListener("click", () => {
  generated = 0;
  renderGen('Prompt: "The cat". This is a pre-written example, not a real model.');
});
renderGen('Prompt: "The cat". This is a pre-written example, not a real model.');
</script>
