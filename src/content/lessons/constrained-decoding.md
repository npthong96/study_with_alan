---
title: "Constrained Decoding: How Outlines and xgrammar Force the Format"
description: "How masking logits makes a model follow a JSON schema, regex or list of choices, how libraries make it fast, and how to use it with outlines and vLLM."
date: 2026-12-11
topic: "LLM in Practice"
num: 8
tags:
  - "LLM in Practice"
readingTime: 18
intro: "How can an API <em>promise</em> that the output matches your schema, when the model only predicts the next token? The trick is <strong>constrained decoding</strong>: at every step, tokens that would break the format are removed before sampling. In this lesson you see the idea token by token, learn how libraries like <strong>outlines</strong> and <strong>xgrammar</strong> make it fast, and use it on your own models."
objectives:
  - "Explain how masking logits forces the output to follow a format."
  - "Describe how a schema becomes a state machine with precomputed allowed tokens."
  - "Use outlines with a local Hugging Face model, and structured outputs on a vLLM server."
  - "Know the limits: the format is forced, the truth is not, and quality can drop."
quiz:
  - question: "How does constrained decoding make sure the output follows the format?"
    options:
      - "It asks the model nicely in the system prompt"
      - "Before each sampling step, it sets the logits of tokens that would break the format to −∞"
      - "It fixes the text after generation with regular expressions"
      - "It retries until the output is valid"
    answer: 1
    explanation: "Forbidden tokens get probability 0, so they can never be chosen. Nothing needs to be fixed afterwards."
  - question: "After the forbidden tokens are masked, what happens to the probabilities of the allowed tokens?"
    options:
      - "They stay the same and do not add up to 1"
      - "They are renormalized (softmax over the allowed tokens only), then sampling works as usual"
      - "They are all set to the same value"
      - "Only the first allowed token can be chosen"
    answer: 1
    explanation: "The usual sampling settings (greedy, temperature, top-p) then work on the allowed tokens only."
  - question: "Why is constrained decoding harder at the token level than at the character level?"
    options:
      - "Because tokens are always one character"
      - "Because one token can cover several grammar pieces (like \":) and the whole vocabulary must be checked at every step"
      - "Because JSON has no grammar"
      - "Because GPUs cannot read text"
    answer: 1
    explanation: "With 100k+ tokens of different lengths, the library must know which ones keep the text valid. Precomputing this per state is what makes outlines and xgrammar fast."
  - question: "The output is already a complete, valid object. Which token is allowed next?"
    options:
      - "Any token"
      - "Only the end-of-sequence token"
      - "Only a new line"
      - "Only a closing brace"
    answer: 1
    explanation: "Anything after a complete object would make it invalid, so generation is forced to stop."
  - question: "Which statement about constrained decoding is true?"
    options:
      - "It guarantees the values are correct"
      - "It guarantees the format, but the model can still choose a wrong value, and strict formats can lower answer quality"
      - "It only works with OpenAI models"
      - "It makes every request slower by 10 times"
    answer: 1
    explanation: "The model still picks among allowed tokens by its own probabilities. Wrong but valid values are possible, so you still validate and test."
references:
  - "Willard &amp; Louf (2023). <a href=\"https://arxiv.org/abs/2307.09702\">Efficient Guided Generation for Large Language Models</a>. The idea behind outlines: regex to state machine to token index."
  - "Dong et al. (2024). <a href=\"https://arxiv.org/abs/2411.15100\">XGrammar: Flexible and Efficient Structured Generation Engine for Large Language Models</a>."
  - "Tam et al. (2024). <a href=\"https://arxiv.org/abs/2408.02442\">Let Me Speak Freely? A Study on the Impact of Format Restrictions on Performance of LLMs</a>."
  - "Outlines. <a href=\"https://github.com/dottxt-ai/outlines\">dottxt-ai/outlines on GitHub</a>."
  - "vLLM. <a href=\"https://docs.vllm.ai/en/latest/features/structured_outputs.html\">Structured Outputs</a>."
---

      <section class="chapter" id="section-1">
      <h2>1. The idea: remove the bad tokens</h2>
      <p>Remember how text is generated (LLM Basics - 6): at each step the model gives a score (<strong>logit</strong>) to every token in its vocabulary, softmax turns the scores into probabilities, and one token is sampled.</p>
      <p>Constrained decoding adds <strong>one step</strong> before softmax:</p>
      <ol>
        <li>Look at the text so far and the format rules (a schema, a regex or a list of choices).</li>
        <li>For every token, ask: "if I add this token, can the text still become valid?"</li>
        <li>Set the logit of every "no" token to <strong>−∞</strong>. Its probability becomes 0.</li>
        <li>Run softmax and sampling as usual on the tokens that are left.</li>
      </ol>
      <p>Because a forbidden token can never be picked, the final text <strong>must</strong> match the format. No cleaning, no retries.</p>
      <p>CV comparison: it is like class masking in a detector. If you know only "car", "bus" and "truck" can appear in a parking lot, you set the scores of the other classes to −∞ before taking the arg-max.</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Watch it token by token</h2>
      <p>The format here is very small: the output must be <code>{"label": "positive"}</code>, <code>{"label": "negative"}</code> or <code>{"label": "neutral"}</code>. The rule for each token is: <em>allowed if the text stays the start of a valid output</em>. The logits are made-up numbers for a chatty model, and decoding is greedy.</p>
      <p>Try it with the constraint <strong>off</strong> first, then <strong>on</strong>. Watch step 6: the model prefers <code>Pos</code> with a capital letter, but the enum only allows lowercase.</p>
      <details class="lab">
        <summary>Interactive lab — masking tokens step by step</summary>
      <div class="demo" id="cd-demo">
        <div class="demo-row">
          <label><input type="checkbox" id="cd-on" checked /> Constrained decoding on</label>
          <button class="btn" type="button" id="cd-next">Next token</button>
          <button class="btn secondary" type="button" id="cd-all">Run to the end</button>
          <button class="btn secondary" type="button" id="cd-reset">Reset</button>
        </div>
        <p class="demo-head">Output so far</p>
        <div class="output" id="cd-text"></div>
        <div id="cd-table"></div>
        <p class="result" id="cd-result" aria-live="polite"></p>
      </div>
      </details>
      <p>Two things to notice. First, with the constraint on, the model never writes "Sure!" or a code fence, because <code>{</code> is the only allowed start. Second, at the end only <code>&lt;eos&gt;</code> (end of sequence) is allowed, so the model is forced to stop.</p>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Making it fast: state machines and token indexes</h2>
      <p>Checking 150,000 tokens against a schema at every step sounds slow. Libraries solve this in two ways.</p>
      <h3>outlines: precompute an index</h3>
      <p>The outlines paper (Willard &amp; Louf, 2023) turns the format into a <strong>finite-state machine</strong> (FSM). A JSON schema becomes a regular expression, and the regex becomes an FSM: each state means "where we are in the format". Then, <em>once, before generation</em>, it computes for every state which vocabulary tokens are allowed and which state each one leads to. During generation, finding the mask is just a lookup.</p>
      <h3>xgrammar: a pushdown automaton</h3>
      <p>JSON can nest objects inside lists inside objects. A plain FSM handles this badly, so <strong>xgrammar</strong> uses a <strong>pushdown automaton</strong> (a state machine with a stack, like the one that matches brackets). Its main speed trick: most tokens can be checked <em>ahead of time</em> without knowing the stack (context-independent), and only a small number must be checked during generation (context-dependent). xgrammar is the default structured-output backend in vLLM and is also used by SGLang and TensorRT-LLM, with very small overhead per token.</p>
      <h3>Why tokens make it tricky</h3>
      <p>Grammar rules talk about characters, but models write <strong>tokens</strong> (LLM Basics - 1). One token like <code>":</code> closes a key <em>and</em> adds the colon. Another like <code> "pos</code> starts a string <em>and</em> begins its value. The library must handle every such token correctly, which is why you should use a tested library instead of writing your own mask.</p>
      <p>Other tools use the same idea: llama.cpp has <strong>GBNF grammars</strong> and JSON-schema support, and Ollama uses this when you pass a schema.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. The code: outlines and vLLM</h2>
      <p class="note"><strong>Libraries in this lesson:</strong> <code>outlines</code> 1.x with Hugging Face <code>transformers</code> (runs the model inside your Python process), and a <strong>vLLM</strong> server with <code>response_format</code> (xgrammar inside). Both accept a Pydantic class or a JSON schema.</p>
      <h3>outlines with a local Hugging Face model</h3>
<pre class="output"><code># pip install outlines transformers torch
from typing import Literal
from pydantic import BaseModel
import outlines
from transformers import AutoModelForCausalLM, AutoTokenizer
<span></span>
name = "Qwen/Qwen2.5-0.5B-Instruct"          # tiny model: format errors are common without constraints
model = outlines.from_transformers(
    AutoModelForCausalLM.from_pretrained(name),
    AutoTokenizer.from_pretrained(name),
)
<span></span>
class Review(BaseModel):
    label: Literal["positive", "negative", "neutral"]
    stars: int
<span></span>
prompt = "Classify this review as JSON with label and stars (1-5): 'Great phone, but the battery dies by noon.'"
<span></span>
raw = model(prompt, Review, max_new_tokens=60)     # always valid JSON for Review
review = Review.model_validate_json(raw)
print(review)
<span></span>
# Only one of these strings can come out:
label = model(prompt, Literal["positive", "negative", "neutral"])
print(label)</code></pre>
      <p>This is the outlines 1.x API. Older tutorials use <code>outlines.generate.json(model, Review)</code>; the idea is the same. outlines can also constrain to a regex or a full grammar.</p>
      <h3>vLLM server (xgrammar inside)</h3>
<pre class="output"><code># Terminal: vllm serve Qwen/Qwen2.5-7B-Instruct
from openai import OpenAI
<span></span>
vclient = OpenAI(base_url="http://localhost:8000/v1", api_key="none")
resp = vclient.chat.completions.create(
    model="Qwen/Qwen2.5-7B-Instruct",
    messages=[{"role": "user", "content": prompt}],
    response_format=schema_format(Review),   # helper from LLM in Practice - 7
)
print(Review.model_validate_json(resp.choices[0].message.content))</code></pre>
      <p>vLLM can also constrain to a regex, a list of choices or a grammar through <code>extra_body</code>. The parameter names changed between versions (<code>guided_choice</code> in older releases, <code>structured_outputs</code> in newer ones), so check the docs for your version.</p>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Limits and good habits</h2>
      <ul>
        <li><strong>The format is forced, the truth is not.</strong> If the model is unsure, the mask can push it into a <em>valid but wrong</em> value. You still validate rules (LLM in Practice - 7) and test on labeled data.</li>
        <li><strong>Strict formats can lower quality.</strong> Some studies found that forcing JSON from the first token hurts reasoning tasks (Tam et al., 2024). Two fixes: put a <code>reasoning</code> field <em>before</em> the answer field, or let the model think in free text first and then format the result in a second call.</li>
        <li><strong>Field order matters.</strong> The model writes the fields in schema order, left to right (LLM Basics - 2). It cannot "go back" to change an earlier field.</li>
        <li><strong>Cut-offs still break JSON.</strong> If <code>max_tokens</code> stops the output early, the closing braces are never written. Leave enough tokens.</li>
        <li><strong>You need control over decoding.</strong> It works on your own models (outlines, vLLM, SGLang, llama.cpp, Ollama) and with APIs that offer structured outputs. You cannot add it to a closed API from outside.</li>
        <li><strong>The first call can be slower</strong> while the grammar is compiled. Servers cache it, so reuse the same schema.</li>
      </ul>
      </section>
      <section class="chapter" id="section-6">
      <h2>6. Exercise</h2>
      <ol>
        <li>Load <code>Qwen/Qwen2.5-0.5B-Instruct</code> (or another tiny model) with plain <code>transformers</code> and ask for the <code>Review</code> JSON on 20 reviews. Count how many outputs fail <code>Review.model_validate_json</code>.</li>
        <li>Run the same 20 with outlines. The failure count should be 0. Now check the <em>values</em>: how many labels are wrong?</li>
        <li>Measure time per request with and without constraints.</li>
        <li>Move a <code>reasoning: str</code> field before <code>label</code> in the class. Does label accuracy change? Does it cost more tokens?</li>
        <li>If you have a GPU server: do the same through vLLM with <code>response_format</code> and compare the speed.</li>
      </ol>
      </section>
      <section class="chapter" id="section-7">
      <h2>Key takeaways</h2>
      <ul>
        <li>Constrained decoding sets forbidden tokens to <strong>−∞</strong> before sampling, so the output <strong>must</strong> follow the format.</li>
        <li>Libraries make it fast by turning the format into a <strong>state machine</strong> and precomputing allowed tokens (outlines: FSM index; xgrammar: pushdown automaton).</li>
        <li>Use <strong>outlines</strong> inside Python with Hugging Face models, or <strong>vLLM/Ollama/llama.cpp</strong> on a server. Hosted APIs offer it as "structured outputs".</li>
        <li>It forces the <strong>format, not the truth</strong>. Mind field order, leave enough tokens, and still validate.</li>
      </ul>
      </section>
<script>
// ---- Token masking demo (made-up logits, greedy decoding) ----
const cdValid = ['{"label": "positive"}', '{"label": "negative"}', '{"label": "neutral"}'];
const EOS = "<eos>";
// Constrained path: candidates at each step.
const cdOnSteps = [
  [["Sure", 3.0], ["Here", 2.1], ["```", 1.4], ["{", 1.2], ['{"', 1.0]],
  [["\n", 2.2], ['"', 1.7], ['"label', 1.1], [" ", 0.6]],
  [["label", 3.2], ["sentiment", 1.4], ["Label", 1.1]],
  [['":', 3.0], ['"', 1.0], ['":"', 0.8]],
  [[' "', 3.1], ['"', 1.5], ["\n", 0.7]],
  [["Pos", 2.4], ["pos", 1.9], ["Positive", 1.2], ["neg", 0.4], ["mixed", 0.3], ["neutral", 0.2]],
  [["itive", 3.5], ["ITIVE", 0.2], ["ture", 0.1]],
  [['"}', 2.6], ['",', 1.6], ['"', 1.0]],
  [["\n```", 2.8], [EOS, 1.5], ["\n", 0.9]],
];
// Free path: what the chatty model writes with no constraint.
const cdOffSteps = [
  [["Sure", 3.0], ["Here", 2.1], ["```", 1.4], ["{", 1.2]],
  [["!", 2.8], [",", 1.9], [".", 0.7]],
  [[" Here", 2.5], [" The", 1.6], [" {", 0.9]],
  [[" is", 3.0], ["'s", 2.0]],
  [[" the", 2.7], [" my", 0.5]],
  [[" JSON", 2.4], [" answer", 1.9]],
  [[":\n", 2.6], [":", 1.5]],
  [["```json\n", 2.2], ["{", 1.8]],
  [['{"', 3.0], ["{\n", 1.4]],
  [["label", 3.1], ["sentiment", 1.5]],
  [['":', 3.0], ['"', 0.6]],
  [[' "', 3.0], ['"', 1.0]],
  [["Pos", 2.4], ["pos", 1.9], ["Positive", 1.2]],
  [["itive", 3.5], ["ITIVE", 0.2]],
  [['"}', 2.6], ['",', 1.6]],
  [["\n```", 2.8], [EOS, 1.5]],
  [[EOS, 3.0], ["\n", 0.4]],
];
const cdOn = document.getElementById("cd-on");
const cdTextEl = document.getElementById("cd-text");
const cdTable = document.getElementById("cd-table");
const cdResult = document.getElementById("cd-result");
const cdNextBtn = document.getElementById("cd-next");
const cdAllBtn = document.getElementById("cd-all");
const cdEsc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const cdShow = (t) => cdEsc(t === EOS ? "<eos>" : t.replace(/\n/g, "\\n").replace(/ /g, "␣"));
let cdText = "", cdStep = 0, cdDone = false;
function cdAllowed(text, tok) {
  if (tok === EOS) return cdValid.includes(text);
  return cdValid.some((v) => v.startsWith(text + tok));
}
function cdSoftmax(xs) {
  const m = Math.max(...xs);
  const e = xs.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}
function cdSteps() { return cdOn.checked ? cdOnSteps : cdOffSteps; }
function cdRender(rows) {
  cdTextEl.textContent = cdText || " ";
  if (!rows) { cdTable.innerHTML = ""; return; }
  cdTable.innerHTML = `<table><thead><tr><th>Token</th><th>Logit</th><th>p before</th><th>Mask</th><th>p after</th></tr></thead><tbody>${rows.map((r) =>
    `<tr${r.pick ? ' class="is-selected"' : ""}><td><span class="chip${r.allowed ? "" : " off"}${r.pick ? " pick" : ""}">${cdShow(r.tok)}</span></td><td>${r.logit.toFixed(1)}</td><td>${(r.p * 100).toFixed(1)}%</td><td class="${r.allowed ? "ok" : "bad"}">${r.allowed ? "allowed" : "−∞"}</td><td>${r.allowed ? (r.q * 100).toFixed(1) + "%" : "0%"}</td></tr>`).join("")}</tbody></table>`;
}
function cdCheckFinal() {
  let msg;
  try {
    const obj = JSON.parse(cdText);
    const ok = ["positive", "negative", "neutral"].includes(obj.label);
    msg = ok ? `<span class="ok">✓ json.loads() works and label "${cdEsc(obj.label)}" is in the enum.</span>`
             : `<span class="bad">✗ Valid JSON, but label "${cdEsc(String(obj.label))}" is not in the enum.</span>`;
  } catch (e) {
    msg = '<span class="bad">✗ json.loads() fails: extra text and a code fence around the JSON (and "Positive" is not in the enum).</span>';
  }
  cdResult.innerHTML = msg;
}
function cdNext() {
  if (cdDone) return;
  const cands = cdSteps()[cdStep];
  const constrained = cdOn.checked;
  const probs = cdSoftmax(cands.map(([, l]) => l));
  const allowed = cands.map(([tok]) => !constrained || cdAllowed(cdText, tok));
  const kept = cands.map(([, l], i) => (allowed[i] ? l : -Infinity));
  const q = cdSoftmax(kept.map((l) => (l === -Infinity ? -1e9 : l))).map((x, i) => (allowed[i] ? x : 0));
  let best = -1;
  kept.forEach((l, i) => { if (allowed[i] && (best < 0 || l > kept[best])) best = i; });
  const rows = cands.map(([tok, logit], i) => ({ tok, logit, p: probs[i], allowed: allowed[i], q: q[i], pick: i === best }));
  const tok = cands[best][0];
  cdStep += 1;
  if (tok === EOS) { cdDone = true; cdCheckFinal(); }
  else cdText += tok;
  cdRender(rows);
  if (!cdDone) cdResult.textContent = `Step ${cdStep}: picked ${tok === EOS ? "<eos>" : JSON.stringify(tok)}.`;
  cdNextBtn.disabled = cdAllBtn.disabled = cdDone;
}
function cdReset() {
  cdText = ""; cdStep = 0; cdDone = false;
  cdResult.textContent = "Press \"Next token\" to start.";
  cdNextBtn.disabled = cdAllBtn.disabled = false;
  cdRender(null);
}
cdNextBtn.addEventListener("click", cdNext);
cdAllBtn.addEventListener("click", () => { while (!cdDone) cdNext(); });
document.getElementById("cd-reset").addEventListener("click", cdReset);
cdOn.addEventListener("change", cdReset);
cdReset();
</script>
