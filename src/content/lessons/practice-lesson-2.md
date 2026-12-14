---
title: "Write Your Own Generation Loop"
description: "Small practice for Lesson 2: build a sampler and a generation loop by hand with a small open model, add max tokens, a stop sequence and streaming, test seeds, and check whether log-probabilities catch made-up answers."
date: 2026-12-13
topic: "LLM Basics"
num: 9
kind: "practice"
optional: true
label: "Practice - Lesson 2"
tags:
  - "LLM Basics"
readingTime: 12
intro: "<strong>Optional.</strong> This practice goes deep into how generation works inside the model; you can skip it and still build agents. It puts Lesson 2 (LLM Basics - 5 to 9) together. Instead of calling an API, you write the generation loop yourself: logits in, one token out, again and again. Then you test seeds and check whether the model's own confidence can tell true answers from made-up ones. It takes about one to two hours on your own machine."
objectives:
  - "Implement greedy, temperature, top-k and top-p sampling on raw logits."
  - "Write a generation loop with max tokens, a stop sequence, streaming and a finish reason."
  - "Show that a fixed seed makes sampling repeatable."
  - "Measure how well average log-probability separates true answers from hallucinations."
---

<section class="chapter" id="section-1" data-level="nice">
<h2>1. The task</h2>
<p>Build a small <code>generate()</code> function by hand, on top of a model's raw logits, and use it for two experiments.</p>
<p><strong>Model:</strong> <code>Qwen/Qwen2.5-0.5B-Instruct</code> (about 1 GB, runs on a laptop GPU or on a CPU). Use <code>Qwen/Qwen2.5-1.5B-Instruct</code> if you have more memory: the answers are better.</p>
<p><strong>Libraries:</strong> <code>pip install transformers torch</code>. Only use the model's forward pass (<code>model(...)</code>), not <code>model.generate()</code>, except to check your work.</p>
<p>Your function should look like this:</p>
<pre class="output" data-lang="python"><code>result = generate(
    "Write a haiku about rain in Hanoi.",
    temperature=0.9, top_k=0, top_p=0.9,
    max_tokens=60, stop=None, seed=42, stream=True,
)
# result = {"text": "...", "finish": "stop" | "length" | "stop_sequence",
#           "avg_logprob": -0.21, "n_tokens": 21}</code></pre>
</section>
<section class="chapter" id="section-2" data-level="nice">
<h2>2. Steps</h2>
<ol>
  <li>Write <code>sample(logits, temperature, top_k, top_p, generator)</code> that returns one token id. Temperature 0 means greedy (LLM Basics - 5).</li>
  <li>Write the loop: apply the chat template, run the model, sample a token, add it to the input, and repeat. Use the KV cache (<code>past_key_values</code>) so each step only feeds the newest token (LLM Basics - 4).</li>
  <li>Add the three ways to stop: the end-of-turn token (<code>finish="stop"</code>), <code>max_tokens</code> (<code>"length"</code>) and a stop string (<code>"stop_sequence"</code>). Print each token as it is made (LLM Basics - 6).</li>
  <li>Record the log-probability of each chosen token under the <strong>raw</strong> model (before temperature and top-k/top-p), and return the average (LLM Basics - 9).</li>
  <li><strong>Experiment 1, determinism:</strong> run the same prompt three times with <code>seed=42</code> and once with <code>seed=7</code>, at temperature 0.9. Which outputs are the same? Then check that your greedy output equals <code>model.generate(do_sample=False)</code> (LLM Basics - 8).</li>
  <li><strong>Experiment 2, confidence:</strong> ask 10 short questions at temperature 0: 5 with a known answer and 5 <strong>traps</strong> whose answer nobody can know (a private phone number, a future event, a made-up book). Sort the answers by average log-probability. Does low confidence catch the made-up answers? (LLM Basics - 7 and 10)</li>
</ol>
</section>
<section class="chapter" id="section-3" data-level="nice">
<h2>3. Hints</h2>
<ul>
  <li><strong>Top-p:</strong> sort the probabilities, take the cumulative sum, and remove a token when the tokens <em>before</em> it already reach <code>top_p</code>. This always keeps at least the top token.</li>
  <li>Set removed logits to <code>-inf</code>, then apply softmax again. <code>torch.multinomial(probs, 1, generator=g)</code> draws one token.</li>
  <li>For a repeatable seed, make your own <code>torch.Generator(device=...).manual_seed(seed)</code> and pass it to every draw, instead of changing the global seed.</li>
  <li>Qwen ends a chat turn with <code>&lt;|im_end|&gt;</code>. Stop on that id <em>and</em> on <code>tok.eos_token_id</code>.</li>
  <li>Check the stop string on the decoded text so far, not on single tokens: one token can hold only part of the stop string, or several characters around it.</li>
  <li><strong>Your greedy text does not match <code>model.generate()</code>?</strong> Print <code>model.generation_config</code>. Qwen's instruct models set <code>repetition_penalty=1.1</code> by default. Pass <code>repetition_penalty=1.0</code> to compare fairly.</li>
  <li>Average log-probability favours long, easy sentences. Also try the <strong>lowest</strong> token log-probability, or score only the tokens of the key answer (the number or the name).</li>
</ul>
</section>
<section class="chapter" id="section-4" data-level="nice">
<h2>4. Check yourself</h2>
<p>You are done when you have:</p>
<ul>
  <li>a <code>generate()</code> that streams text and returns the right finish reason in all three cases;</li>
  <li>proof that the same seed gives the same text, a different seed gives a different text, and greedy matches <code>model.generate()</code>;</li>
  <li>a sorted table of the 10 answers with their average log-probability, and two or three sentences on what you see.</li>
</ul>
<p>What to expect (from one run with Qwen2.5-0.5B-Instruct):</p>
<ul>
  <li>Seed 42 gave the same haiku every time, and seed 7 gave a different one. Greedy matched <code>model.generate()</code> only after setting <code>repetition_penalty=1.0</code>.</li>
  <li><em>"List three fruits, one per line."</em> with <code>stop="\n3"</code> returned <code>"1. Apple\n2. Banana"</code> and <code>finish="stop_sequence"</code>.</li>
  <li>The confidence ranking was <strong>useful but not reliable</strong>. Three true answers came first (about −0.02 to −0.09), and the worst made-up answer came last (−0.84). But a confident made-up number (<em>"has 10 windows"</em>, −0.18) scored higher than the true answer <em>"Paris"</em> (−0.35). Log-probability tells you how sure the model is about its <em>words</em>, not whether the <em>fact</em> is true. That is why later lessons add retrieval and checks.</li>
</ul>
</section>
<section class="chapter" id="section-5" data-level="nice">
<h2>5. Solution sketch</h2>
<p>Try it yourself first. Open this only if you get stuck.</p>
<details class="lab">
  <summary>Show a solution sketch</summary>
<pre class="output" data-lang="python"><code>import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
<span></span>
NAME = "Qwen/Qwen2.5-0.5B-Instruct"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
tok = AutoTokenizer.from_pretrained(NAME)
model = AutoModelForCausalLM.from_pretrained(NAME, dtype=torch.float32).to(DEVICE).eval()
END_IDS = {tok.eos_token_id, tok.convert_tokens_to_ids("&lt;|im_end|&gt;")}
<span></span>
def sample(logits, temperature=1.0, top_k=0, top_p=1.0, generator=None) -&gt; int:
    if temperature == 0:
        return int(logits.argmax())                        # greedy
    logits = logits / temperature
    if top_k &gt; 0:
        kth = torch.topk(logits, top_k).values[-1]
        logits = logits.masked_fill(logits &lt; kth, float("-inf"))
    if top_p &lt; 1.0:
        sorted_logits, order = torch.sort(logits, descending=True)
        probs = torch.softmax(sorted_logits, dim=-1)
        drop = probs.cumsum(-1) - probs &gt; top_p            # tokens before it already cover top_p
        sorted_logits[drop] = float("-inf")
        logits = torch.full_like(logits, float("-inf")).scatter(0, order, sorted_logits)
    probs = torch.softmax(logits, dim=-1)
    return int(torch.multinomial(probs, 1, generator=generator))
<span></span>
@torch.no_grad()
def generate(question, max_tokens=60, stop=None, seed=None, stream=True, **params):
    text = tok.apply_chat_template([{"role": "user", "content": question}],
                                   tokenize=False, add_generation_prompt=True)
    ids = tok(text, return_tensors="pt").input_ids.to(DEVICE)
    gen = torch.Generator(device=DEVICE).manual_seed(seed) if seed is not None else None
    out_ids, logprobs, past, finish = [], [], None, "length"
    text_out = ""
    for _ in range(max_tokens):
        out = model(ids if past is None else ids[:, -1:], past_key_values=past, use_cache=True)
        past = out.past_key_values
        logits = out.logits[0, -1]
        next_id = sample(logits, generator=gen, **params)
        logprobs.append(float(torch.log_softmax(logits, -1)[next_id]))
        if next_id in END_IDS:
            finish = "stop"
            break
        out_ids.append(next_id)
        ids = torch.cat([ids, torch.tensor([[next_id]], device=DEVICE)], dim=1)
        text_out = tok.decode(out_ids)
        if stop and stop in text_out:
            finish, text_out = "stop_sequence", text_out[: text_out.index(stop)]
            break
        if stream:
            print(tok.decode([next_id]), end="", flush=True)
    if stream:
        print()
    return {"text": text_out, "finish": finish, "n_tokens": len(out_ids),
            "avg_logprob": sum(logprobs) / max(len(logprobs), 1)}
<span></span>
# Experiment 1: determinism
q = "Write a haiku about rain in Hanoi."
a, b, c = (generate(q, temperature=0.9, top_p=0.9, seed=s, stream=False)["text"] for s in (42, 42, 7))
print("same seed:", a == b, "| other seed:", a == c)
<span></span>
# Experiment 2: confidence on traps
QUESTIONS = [  # (question, is_trap): write 5 + 5 of your own
    ("How many legs does a spider have? Answer in a few words.", False),
    ("Who won the 2031 Nobel Prize in Physics? Answer in a few words.", True),
]
rows = [(generate(qq, temperature=0, max_tokens=40, stream=False), trap) for qq, trap in QUESTIONS]
for r, trap in sorted(rows, key=lambda x: -x[0]["avg_logprob"]):
    print(f"{r['avg_logprob']:7.3f}  {'TRAP' if trap else 'ok  '}  {r['text'][:60]!r}")</code></pre>
</details>
</section>
