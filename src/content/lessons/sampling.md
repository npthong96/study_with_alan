---
title: "From Logits to Sampling: Greedy, Temperature, Top-k, Top-p"
description: "How an LLM turns scores into the next token: softmax, greedy decoding, temperature, top-k and top-p sampling."
date: 2026-12-11
topic: "LLM Basics"
num: 5
tags:
  - "LLM Basics"
readingTime: 25
intro: "At every step, the model gives a score to every token in its vocabulary. How do we pick one? This choice is called <strong>decoding</strong> or <strong>sampling</strong>, and it changes the answer a lot: the same model can be boring, creative, or full of nonsense depending on a few settings."
objectives:
  - "Explain how logits become probabilities with softmax."
  - "Describe greedy decoding and its problems."
  - "Explain what temperature, top-k and top-p do."
  - "Write softmax, temperature, top-k and top-p in plain Python, and see their effect on a real model."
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
---
<section class="chapter" id="section-1" data-level="must">
<h2>1. From logits to probabilities</h2>
<p>An LLM writes one token at a time. At every step, its last layer gives one number to <strong>every</strong> token in its vocabulary (often more than 100,000 tokens). These raw scores are called <strong>logits</strong>. A higher logit means the model likes that token more as the next one.</p>
<p>Logits can be any number, even negative, so we cannot use them as chances directly. <strong>Softmax</strong> turns them into probabilities: it makes every number positive with <code>e<sup>x</sup></code>, then divides by the total so they add up to 1.</p>
<p class="note" style="text-align:center"><code>p(token) = e<sup>logit</sup> / sum of e<sup>logit</sup> over all tokens</code></p>
<figure class="figure">
  <svg id="sm" viewBox="0 0 640 270" role="img" aria-labelledby="sm-title">
    <title id="sm-title">Eight possible next tokens after "The cat sat on the". Their logits go from +3.2 for mat down to -1.5 for banana. After softmax, mat gets 41.7 percent, floor 22.9, sofa 15.3, bed 10.3, roof 4.6, table 3.8, moon 1.0 and banana 0.4 percent.</title>
    <style>
      #sm .bar { fill: var(--accent); }
      #sm .t { font: 13px sans-serif; fill: var(--text); }
      #sm .s { font: 13px monospace; fill: var(--muted); }
      #sm .h { font: 700 13px sans-serif; fill: var(--text); }
      #sm .arrow { stroke: var(--muted); fill: none; }
    </style>
    <text class="h" x="40" y="30">Token</text><text class="h" x="104" y="30">Logit</text>
    <text class="h" x="250" y="30">Probability after softmax</text>
    <path class="arrow" d="M165 150 H232 M226 145 L232 150 L226 155" /><text class="s" x="168" y="142">softmax</text>
    <text class="t" x="92" y="63" text-anchor="end">mat</text><text class="s" x="150" y="63" text-anchor="end">+3.2</text><rect class="bar" x="250" y="50" width="291.8" height="18" /><text class="t" x="547.8" y="63">41.7%</text><text class="t" x="92" y="89" text-anchor="end">floor</text><text class="s" x="150" y="89" text-anchor="end">+2.6</text><rect class="bar" x="250" y="76" width="160.2" height="18" /><text class="t" x="416.2" y="89">22.9%</text><text class="t" x="92" y="115" text-anchor="end">sofa</text><text class="s" x="150" y="115" text-anchor="end">+2.2</text><rect class="bar" x="250" y="102" width="107.4" height="18" /><text class="t" x="363.4" y="115">15.3%</text><text class="t" x="92" y="141" text-anchor="end">bed</text><text class="s" x="150" y="141" text-anchor="end">+1.8</text><rect class="bar" x="250" y="128" width="72.0" height="18" /><text class="t" x="328.0" y="141">10.3%</text><text class="t" x="92" y="167" text-anchor="end">roof</text><text class="s" x="150" y="167" text-anchor="end">+1.0</text><rect class="bar" x="250" y="154" width="32.3" height="18" /><text class="t" x="288.3" y="167">4.6%</text><text class="t" x="92" y="193" text-anchor="end">table</text><text class="s" x="150" y="193" text-anchor="end">+0.8</text><rect class="bar" x="250" y="180" width="26.5" height="18" /><text class="t" x="282.5" y="193">3.8%</text><text class="t" x="92" y="219" text-anchor="end">moon</text><text class="s" x="150" y="219" text-anchor="end">-0.5</text><rect class="bar" x="250" y="206" width="7.2" height="18" /><text class="t" x="263.2" y="219">1.0%</text><text class="t" x="92" y="245" text-anchor="end">banana</text><text class="s" x="150" y="245" text-anchor="end">-1.5</text><rect class="bar" x="250" y="232" width="2.7" height="18" /><text class="t" x="258.7" y="245">0.4%</text>
  </svg>
  <figcaption>Figure 1. Softmax turns raw scores (logits) into probabilities that add up to 100%. A higher logit gives a bigger share, but every token keeps a small chance.</figcaption>
</figure>
<p>The numbers in this lesson are an <strong>example</strong> we made for the context “The cat sat on the …”, with only 8 tokens so they fit on the page. A real model has the same shape, just with many more tokens. All the code in sections 1 to 5 is plain Python: you need no model and no package to run it.</p>
<h3>Step 1: softmax in Python</h3>
<pre class="output" data-lang="python"><code>import math
<span></span>
words  = ["mat", "floor", "sofa", "bed", "roof", "table", "moon", "banana"]
logits = [3.2, 2.6, 2.2, 1.8, 1.0, 0.8, -0.5, -1.5]   # example scores after "The cat sat on the"
<span></span>
def softmax(xs):
    m = max(xs)                              # subtract the max: same result, no overflow
    exps = [math.exp(x - m) for x in xs]
    total = sum(exps)
    return [e / total for e in exps]
<span></span>
probs = softmax(logits)
for w, l, p in zip(words, logits, probs):
    print(f"{w:7} logit {l:5.1f} -&gt; {p:6.1%}")
print("sum:", round(sum(probs), 6))</code></pre>
<pre class="output" data-lang="text"><code>mat     logit   3.2 -&gt;  41.7%
floor   logit   2.6 -&gt;  22.9%
sofa    logit   2.2 -&gt;  15.3%
bed     logit   1.8 -&gt;  10.3%
roof    logit   1.0 -&gt;   4.6%
table   logit   0.8 -&gt;   3.8%
moon    logit  -0.5 -&gt;   1.0%
banana  logit  -1.5 -&gt;   0.4%
sum: 1.0</code></pre>
<p>Every token now has a probability, and they add up to 1. The model has done its job: it has said what it <em>thinks</em> could come next. The <strong>decoding strategy</strong> decides which token we actually take. The rest of this lesson is about that choice.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Greedy decoding: always take the top token</h2>
<p>The simplest strategy is to always take the token with the highest probability. This is called <strong>greedy decoding</strong>.</p>
<h3>Step 1: greedy in Python</h3>
<pre class="output" data-lang="python"><code>best = max(range(len(probs)), key=lambda i: probs[i])
print("greedy picks:", words[best])</code></pre>
<pre class="output" data-lang="text"><code>greedy picks: mat</code></pre>
<h3>Step 2: greedy with a real model</h3>
<p>Now the same idea with your local model. We use the OpenAI API pointed at Ollama, as in <a href="../setup-ollama/">Setup - Ollama</a>. With <code>temperature=0</code>, the server uses greedy decoding. We ask the same question three times. The results below are from one run; yours may differ a little.</p>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # Ollama on your computer
MODEL = "qwen2.5:1.5b"
<span></span>
def ask(question, **settings):
    """Ask one question with the given sampling settings. Returns the answer text."""
    r = client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": question}], **settings)
    return r.choices[0].message.content.strip()
<span></span>
ask("Hi", max_tokens=1)  # warm-up: load the model first
<span></span>
q1 = "Finish this sentence with a few words: The cat sat on the"
for i in range(3):
    print(repr(ask(q1, temperature=0, max_tokens=20)))</code></pre>
<pre class="output" data-lang="text"><code>'back of the chair.'
'back of the chair.'
'back of the chair.'</code></pre>
<p>Three times the same answer, word for word. That is the point of greedy decoding:</p>
<ul>
  <li><strong>Good:</strong> it is predictable. The same input gives the same output (almost always; the optional LLM Basics - 8 explains the small exceptions). This is what you want for extraction, classification and JSON.</li>
  <li><strong>Bad:</strong> for long or creative text it is often dull, and it can get stuck in loops like “I think that I think that I think…”. Taking the best token at each step does not always give the best text overall.</li>
</ul>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. Temperature: sharper or flatter</h2>
<p>Instead of always taking the top token, we can <strong>sample</strong>: pick a token at random, but follow the probabilities. A token with 42% is chosen about 42 times out of 100. To control how adventurous this is, we use the <strong>temperature</strong> T. We divide every logit by T <em>before</em> the softmax:</p>
<p class="note" style="text-align:center"><code>p(token) = softmax(logit / T)</code></p>
<figure class="figure">
  <svg id="tp" viewBox="0 0 640 225" role="img" aria-labelledby="tp-title">
    <title id="tp-title">The same eight tokens at three temperatures. At T = 0.5, mat gets 66 percent and the rare tokens almost nothing. At T = 1.0, mat gets 42 percent. At T = 1.5 the bars are flatter: mat 32 percent, and moon and banana together get about 4 percent.</title>
    <style>
      #tp .bar { fill: var(--accent); }
      #tp .t { font: 12px sans-serif; fill: var(--text); }
      #tp .s { font: 11px sans-serif; fill: var(--muted); }
      #tp .h { font: 700 13px sans-serif; fill: var(--text); }
    </style>
    <text class="h" x="95" y="24" text-anchor="middle">T = 0.5 (sharper)</text><text class="t" x="48" y="50" text-anchor="end">mat</text><rect class="bar" x="54" y="38" width="125.1" height="15" /><text class="s" x="183.1" y="50">66%</text><text class="t" x="48" y="72" text-anchor="end">floor</text><rect class="bar" x="54" y="60" width="37.7" height="15" /><text class="s" x="95.7" y="72">20%</text><text class="t" x="48" y="94" text-anchor="end">sofa</text><rect class="bar" x="54" y="82" width="16.9" height="15" /><text class="s" x="74.9" y="94">9%</text><text class="t" x="48" y="116" text-anchor="end">bed</text><rect class="bar" x="54" y="104" width="7.6" height="15" /><text class="s" x="65.6" y="116">4%</text><text class="t" x="48" y="138" text-anchor="end">roof</text><rect class="bar" x="54" y="126" width="1.5" height="15" /><text class="s" x="59.5" y="138">1%</text><text class="t" x="48" y="160" text-anchor="end">table</text><rect class="bar" x="54" y="148" width="1.0" height="15" /><text class="s" x="59.0" y="160">1%</text><text class="t" x="48" y="182" text-anchor="end">moon</text><rect class="bar" x="54" y="170" width="0.1" height="15" /><text class="s" x="58.1" y="182">0%</text><text class="t" x="48" y="204" text-anchor="end">banana</text><rect class="bar" x="54" y="192" width="0.0" height="15" /><text class="s" x="58.0" y="204">0%</text><text class="h" x="308" y="24" text-anchor="middle">T = 1.0 (the model's own)</text><text class="t" x="261" y="50" text-anchor="end">mat</text><rect class="bar" x="267" y="38" width="79.2" height="15" /><text class="s" x="350.2" y="50">42%</text><text class="t" x="261" y="72" text-anchor="end">floor</text><rect class="bar" x="267" y="60" width="43.5" height="15" /><text class="s" x="314.5" y="72">23%</text><text class="t" x="261" y="94" text-anchor="end">sofa</text><rect class="bar" x="267" y="82" width="29.1" height="15" /><text class="s" x="300.1" y="94">15%</text><text class="t" x="261" y="116" text-anchor="end">bed</text><rect class="bar" x="267" y="104" width="19.5" height="15" /><text class="s" x="290.5" y="116">10%</text><text class="t" x="261" y="138" text-anchor="end">roof</text><rect class="bar" x="267" y="126" width="8.8" height="15" /><text class="s" x="279.8" y="138">5%</text><text class="t" x="261" y="160" text-anchor="end">table</text><rect class="bar" x="267" y="148" width="7.2" height="15" /><text class="s" x="278.2" y="160">4%</text><text class="t" x="261" y="182" text-anchor="end">moon</text><rect class="bar" x="267" y="170" width="2.0" height="15" /><text class="s" x="273.0" y="182">1%</text><text class="t" x="261" y="204" text-anchor="end">banana</text><rect class="bar" x="267" y="192" width="0.7" height="15" /><text class="s" x="271.7" y="204">0%</text><text class="h" x="521" y="24" text-anchor="middle">T = 1.5 (flatter)</text><text class="t" x="474" y="50" text-anchor="end">mat</text><rect class="bar" x="480" y="38" width="60.5" height="15" /><text class="s" x="544.5" y="50">32%</text><text class="t" x="474" y="72" text-anchor="end">floor</text><rect class="bar" x="480" y="60" width="40.6" height="15" /><text class="s" x="524.6" y="72">21%</text><text class="t" x="474" y="94" text-anchor="end">sofa</text><rect class="bar" x="480" y="82" width="31.1" height="15" /><text class="s" x="515.1" y="94">16%</text><text class="t" x="474" y="116" text-anchor="end">bed</text><rect class="bar" x="480" y="104" width="23.8" height="15" /><text class="s" x="507.8" y="116">13%</text><text class="t" x="474" y="138" text-anchor="end">roof</text><rect class="bar" x="480" y="126" width="14.0" height="15" /><text class="s" x="498.0" y="138">7%</text><text class="t" x="474" y="160" text-anchor="end">table</text><rect class="bar" x="480" y="148" width="12.2" height="15" /><text class="s" x="496.2" y="160">6%</text><text class="t" x="474" y="182" text-anchor="end">moon</text><rect class="bar" x="480" y="170" width="5.1" height="15" /><text class="s" x="489.1" y="182">3%</text><text class="t" x="474" y="204" text-anchor="end">banana</text><rect class="bar" x="480" y="192" width="2.6" height="15" /><text class="s" x="486.6" y="204">1%</text>
  </svg>
  <figcaption>Figure 2. Temperature changes the shape, not the order. Low T gives the top token more; high T gives the rare tokens more.</figcaption>
</figure>
<ul>
  <li><strong>T &lt; 1</strong> (for example 0.5): dividing by a small number makes the gaps between logits <em>bigger</em>, so the top token gets even more. Output is safer and more predictable.</li>
  <li><strong>T = 1</strong>: the model's own probabilities.</li>
  <li><strong>T &gt; 1</strong> (for example 1.5): the gaps get <em>smaller</em>, the bars get flatter, and rare tokens are chosen more often. Output is more varied, but more likely to go wrong.</li>
  <li><strong>T = 0</strong> cannot be used in the formula (you cannot divide by 0), so APIs treat it as greedy decoding.</li>
</ul>
<h3>Step 1: temperature in Python</h3>
<pre class="output" data-lang="python"><code>def with_temperature(logits, T):
    return softmax([l / T for l in logits])
<span></span>
for T in [0.5, 1.0, 1.5]:
    p = with_temperature(logits, T)
    top = ", ".join(f"{w} {x:.0%}" for w, x in zip(words[:3], p[:3]))
    print(f"T={T}: {top} | moon+banana {p[6] + p[7]:.1%}")</code></pre>
<pre class="output" data-lang="text"><code>T=0.5: mat 66%, floor 20%, sofa 9% | moon+banana 0.0%
T=1.0: mat 42%, floor 23%, sofa 15% | moon+banana 1.4%
T=1.5: mat 32%, floor 21%, sofa 16% | moon+banana 4.1%</code></pre>
<p>Temperature never changes the <em>order</em>: “mat” is always first. It only changes how much the top token gets compared with the others. At T = 1.5, the strange tokens “moon” and “banana” get 4.1% together: about one time in 25.</p>
<h3>Step 2: temperature with a real model</h3>
<p>We ask for a coffee shop name five times at each temperature, and count how many different answers we get:</p>
<pre class="output" data-lang="python"><code>q2 = "Suggest one name for a new coffee shop in Hanoi. Answer with the name only."
for T in [0, 0.8, 1.5]:
    answers = [ask(q2, temperature=T, max_tokens=15) for _ in range(5)]
    print(f"T={T}: {len(set(answers))} different -&gt;", answers)</code></pre>
<pre class="output" data-lang="text"><code>T=0: 1 different -&gt; ['"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"']
T=0.8: 4 different -&gt; ['Caffe Expresso Hanoi', 'La Perle des Câbles', '"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"', '"Brewscape Hanoi"']
T=1.5: 5 different -&gt; ['"Cup of Noodle"', 'Starbucks Green Oasis', '"Arpeggio Bean Hanoi"', '"The Bean Nimb"', 'Bao Viet Cafe']</code></pre>
<ul>
  <li><strong>T = 0:</strong> one answer, five times. Good for tests, boring for brainstorming.</li>
  <li><strong>T = 0.8:</strong> some variety, and all answers still make sense.</li>
  <li><strong>T = 1.5:</strong> five different answers, but quality drops: “Cup of Noodle” is not a coffee shop, and “Starbucks Green Oasis” uses another company's name.</li>
</ul>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Top-k and top-p: cut off the long tail</h2>
<p>A real vocabulary has thousands of very unlikely tokens. Each one is tiny, but <em>together</em> they can hold a few percent. If sampling picks one of them, the sentence can go wrong, and the model then continues from that mistake. Two methods cut off this “long tail” before the random pick:</p>
<ul>
  <li><strong>Top-k:</strong> keep only the <em>k</em> most likely tokens, set the rest to 0, and <strong>renormalize</strong> (divide by the new total so the kept tokens add up to 1 again). Simple, but a fixed <em>k</em> is too small when many words fit, and too big when only one word fits.</li>
  <li><strong>Top-p</strong> (also called <em>nucleus sampling</em>): keep the <em>fewest</em> top tokens whose probabilities add up to at least <em>p</em>, for example 0.9, then renormalize. When the model is sure, this group is small; when it is unsure, it is large. It adapts to each step.</li>
</ul>
<figure class="figure">
  <svg id="tpp" viewBox="0 0 640 260" role="img" aria-labelledby="tpp-title">
    <title id="tpp-title">Top-p with p = 0.9 in two situations. After "The cat sat on the", the model is unsure: mat, floor, sofa and bed are kept, four tokens, and the rest are cut. After "The capital of France is", the model is sure: Paris has 96 percent, so only Paris is kept.</title>
    <style>
      #tpp .bar { fill: var(--accent); }
      #tpp .cut { fill: none; stroke: var(--muted); stroke-dasharray: 3 3; }
      #tpp .t { font: 12px sans-serif; fill: var(--text); }
      #tpp .s { font: 11px sans-serif; fill: var(--muted); }
      #tpp .h { font: 700 13px sans-serif; fill: var(--text); }
    </style>
    <text class="h" x="150" y="24" text-anchor="middle">Unsure: “The cat sat on the …”</text><text class="t" x="64" y="50" text-anchor="end">mat</text><rect class="bar" x="70" y="38" width="91.7" height="15" /><text class="s" x="165.7" y="50">42%</text><text class="t" x="64" y="72" text-anchor="end">floor</text><rect class="bar" x="70" y="60" width="50.3" height="15" /><text class="s" x="124.3" y="72">23%</text><text class="t" x="64" y="94" text-anchor="end">sofa</text><rect class="bar" x="70" y="82" width="33.7" height="15" /><text class="s" x="107.7" y="94">15%</text><text class="t" x="64" y="116" text-anchor="end">bed</text><rect class="bar" x="70" y="104" width="22.6" height="15" /><text class="s" x="96.6" y="116">10%</text><text class="t" x="64" y="138" text-anchor="end">roof</text><rect class="cut" x="70" y="126" width="10.2" height="15" /><text class="s" x="84.2" y="138">5%</text><text class="t" x="64" y="160" text-anchor="end">table</text><rect class="cut" x="70" y="148" width="8.3" height="15" /><text class="s" x="82.3" y="160">4%</text><text class="t" x="64" y="182" text-anchor="end">moon</text><rect class="cut" x="70" y="170" width="2.3" height="15" /><text class="s" x="76.3" y="182">1%</text><text class="t" x="64" y="204" text-anchor="end">banana</text><rect class="cut" x="70" y="192" width="2.0" height="15" /><text class="s" x="76.0" y="204">0%</text><text class="s" x="150" y="230" text-anchor="middle">kept: 4 tokens</text><text class="h" x="480" y="24" text-anchor="middle">Sure: “The capital of France is …”</text><text class="t" x="394" y="50" text-anchor="end">Paris</text><rect class="bar" x="400" y="38" width="212.0" height="15" /><text class="s" x="616.0" y="50">96%</text><text class="t" x="394" y="72" text-anchor="end">the</text><rect class="cut" x="400" y="60" width="3.9" height="15" /><text class="s" x="407.9" y="72">2%</text><text class="t" x="394" y="94" text-anchor="end">a</text><rect class="cut" x="400" y="82" width="2.4" height="15" /><text class="s" x="406.4" y="94">1%</text><text class="t" x="394" y="116" text-anchor="end">located</text><rect class="cut" x="400" y="104" width="2.0" height="15" /><text class="s" x="406.0" y="116">1%</text><text class="t" x="394" y="138" text-anchor="end">Lyon</text><rect class="cut" x="400" y="126" width="2.0" height="15" /><text class="s" x="406.0" y="138">0%</text><text class="t" x="394" y="160" text-anchor="end">France</text><rect class="cut" x="400" y="148" width="2.0" height="15" /><text class="s" x="406.0" y="160">0%</text><text class="s" x="480" y="186" text-anchor="middle">kept: 1 token</text>
  </svg>
  <figcaption>Figure 3. Top-p = 0.9 keeps the fewest top tokens that reach 90%. Solid bars are kept; dashed bars are cut. When the model is unsure, more tokens stay; when it is sure, only one.</figcaption>
</figure>
<h3>Step 1: top-k and top-p in Python</h3>
<pre class="output" data-lang="python"><code>def renormalize(probs, keep):
    kept = [p if i in keep else 0.0 for i, p in enumerate(probs)]
    total = sum(kept)
    return [p / total for p in kept]         # the kept tokens add up to 1 again
<span></span>
def top_k(probs, k):
    order = sorted(range(len(probs)), key=lambda i: -probs[i])   # best first
    return renormalize(probs, set(order[:k]))
<span></span>
def top_p(probs, p_limit):
    order = sorted(range(len(probs)), key=lambda i: -probs[i])
    keep, total = set(), 0.0
    for i in order:                          # add tokens until we reach p_limit
        keep.add(i)
        total += probs[i]
        if total &gt;= p_limit:
            break
    return renormalize(probs, keep)
<span></span>
def show(name, ws, ps):
    print(f"{name}: " + ", ".join(f"{w} {p:.0%}" for w, p in zip(ws, ps) if p &gt; 0))
<span></span>
show("top-k=3  ", words, top_k(probs, 3))
show("top-p=0.9", words, top_p(probs, 0.9))
<span></span>
sure_words = ["Paris", "the", "a", "located", "Lyon", "France"]   # after "The capital of France is"
sure = softmax([9.0, 5.0, 4.5, 4.0, 2.0, 1.5])
show("sure,   top-p=0.9", sure_words, top_p(sure, 0.9))
show("unsure, top-p=0.9", words, top_p(probs, 0.9))</code></pre>
<pre class="output" data-lang="text"><code>top-k=3  : mat 52%, floor 29%, sofa 19%
top-p=0.9: mat 46%, floor 25%, sofa 17%, bed 11%
sure,   top-p=0.9: Paris 100%
unsure, top-p=0.9: mat 46%, floor 25%, sofa 17%, bed 11%</code></pre>
<p>Look at the last two lines: the <strong>same</strong> setting, top-p = 0.9, keeps 4 tokens when the model is unsure, and only 1 token when it is sure. Top-k = 3 would keep 3 tokens in both cases, including “the” and “a” after “The capital of France is”.</p>
<h3>Step 2: top-p with a real model</h3>
<p>Top-p matters most at a high temperature. We ask for a sentence about the sea at <code>temperature=1.8</code>, first with no cut (<code>top_p=1.0</code>), then keeping only the top 30% (<code>top_p=0.3</code>):</p>
<pre class="output" data-lang="python"><code>q3 = "Write one short sentence about the sea."
for p in [1.0, 0.3]:
    print(f"temperature=1.8, top_p={p}:")
    for _ in range(3):
        print("   ", repr(ask(q3, temperature=1.8, top_p=p, max_tokens=40)))</code></pre>
<pre class="output" data-lang="text"><code>temperature=1.8, top_p=1.0:
    'The sun dances on the waves as I paddle my kayak in the picturesque sea scenery.'
    'The sea sparkled as it met the bright sunshine.'
    'The ocean washes along the shores of our peaceful island oasis.'
temperature=1.8, top_p=0.3:
    "The vast ocean stretches endlessly, covering a third of the Earth's surface."
    'The vast ocean stretches endlessly, covering a significant portion of our planet.'
    'The vast ocean stretches endlessly, covering millions of square miles.'</code></pre>
<p>With <code>top_p=1.0</code>, every sentence is different. With <code>top_p=0.3</code>, only the safest tokens survive, so the three answers start with the same words, even at a high temperature. A small <code>top_p</code> works almost like a low temperature.</p>
</section>
<section class="chapter" id="section-5" data-level="nice">
<h2>5. The full sampling step</h2>
<p>Now we can put all the pieces in order. This is what happens for <strong>every</strong> token the model writes:</p>
<figure class="figure">
  <svg id="pipe" viewBox="0 0 640 100" role="img" aria-labelledby="pipe-title">
    <title id="pipe-title">The sampling steps in order: logits, divide by temperature, softmax, top-k and top-p cut, renormalize, random pick. With temperature 0, the steps are skipped and the top token is taken.</title>
    <style>
      #pipe .box { fill: var(--accent-soft); stroke: var(--accent); }
      #pipe .t { font: 12px sans-serif; fill: var(--text); }
      #pipe .s { font: 11px sans-serif; fill: var(--muted); }
      #pipe .arrow { stroke: var(--muted); fill: none; }
    </style>
    <rect class="box" x="8" y="30" width="92" height="44" rx="6" /><text class="t" x="54" y="57" text-anchor="middle">Logits</text><path class="arrow" d="M100 52 H112 M107 47 L112 52 L107 57" /><rect class="box" x="113" y="30" width="92" height="44" rx="6" /><text class="t" x="159" y="57" text-anchor="middle">÷ temperature</text><path class="arrow" d="M205 52 H217 M212 47 L217 52 L212 57" /><rect class="box" x="218" y="30" width="92" height="44" rx="6" /><text class="t" x="264" y="57" text-anchor="middle">softmax</text><path class="arrow" d="M310 52 H322 M317 47 L322 52 L317 57" /><rect class="box" x="323" y="30" width="92" height="44" rx="6" /><text class="t" x="369" y="57" text-anchor="middle">top-k / top-p</text><path class="arrow" d="M415 52 H427 M422 47 L427 52 L422 57" /><rect class="box" x="428" y="30" width="92" height="44" rx="6" /><text class="t" x="474" y="57" text-anchor="middle">renormalize</text><path class="arrow" d="M520 52 H532 M527 47 L532 52 L527 57" /><rect class="box" x="533" y="30" width="92" height="44" rx="6" /><text class="t" x="579" y="57" text-anchor="middle">random pick</text>
    <text class="s" x="320" y="94" text-anchor="middle">Temperature 0 skips all of this: take the top token (greedy).</text>
  </svg>
  <figcaption>Figure 4. One sampling step. The model runs this once for every token it writes.</figcaption>
</figure>
<h3>Step 1: one sample() function</h3>
<p>This function uses <code>softmax</code>, <code>top_k</code> and <code>top_p</code> from the steps above. We call it 1,000 times with each setting and count which word it picks:</p>
<pre class="output" data-lang="python"><code>import random
<span></span>
def sample(logits, temperature=1.0, k=None, p=None):
    """One sampling step: returns the index of the chosen token."""
    if temperature == 0:
        return max(range(len(logits)), key=lambda i: logits[i])     # greedy
    probs = softmax([l / temperature for l in logits])
    if k is not None:
        probs = top_k(probs, k)
    if p is not None:
        probs = top_p(probs, p)
    return random.choices(range(len(probs)), weights=probs)[0]    # roll the dice
<span></span>
random.seed(0)   # Python's random numbers: the same every run, so you can compare
for settings in [dict(temperature=0), dict(temperature=1.0),
                 dict(temperature=1.0, p=0.9), dict(temperature=1.5)]:
    counts = {}
    for _ in range(1000):
        w = words[sample(logits, **settings)]
        counts[w] = counts.get(w, 0) + 1
    ordered = sorted(counts.items(), key=lambda kv: -kv[1])
    print(f"{str(settings):40} " + ", ".join(f"{w} {c}" for w, c in ordered))</code></pre>
<pre class="output" data-lang="text"><code>{'temperature': 0}                       mat 1000
{'temperature': 1.0}                     mat 420, floor 226, sofa 163, bed 91, roof 50, table 38, moon 9, banana 3
{'temperature': 1.0, 'p': 0.9}           mat 449, floor 256, sofa 178, bed 117
{'temperature': 1.5}                     mat 309, floor 209, sofa 172, bed 130, table 75, roof 64, moon 24, banana 17</code></pre>
<ul>
  <li><strong>Temperature 0:</strong> “mat” every time. No randomness.</li>
  <li><strong>Temperature 1.0:</strong> the counts follow the probabilities from section 1: “mat” 420 times (41.7%), “floor” 226 times (22.9%), and so on. Even “banana” (0.4%) came 3 times.</li>
  <li><strong>Top-p 0.9:</strong> only the 4 kept tokens ever appear. “moon” and “banana” are gone.</li>
  <li><strong>Temperature 1.5:</strong> the counts are flatter, and the rare words come 2 to 4 times as often.</li>
</ul>
<h3>Step 2: what happens at the extreme</h3>
<p>The OpenAI API allows temperatures up to 2.0. Here is a simple question at 2.0, with and without top-p:</p>
<pre class="output" data-lang="python"><code>q = "Explain in two sentences what a cloud is."
for p in [1.0, 0.9]:
    print(f"temperature=2.0, top_p={p}:")
    for _ in range(2):
        print("   ", repr(ask(q, temperature=2.0, top_p=p, max_tokens=60)[:230]))</code></pre>
<pre class="output" data-lang="text"><code>temperature=2.0, top_p=1.0:
    'A cloud in network and computer usage typically refers to connections via the "pipe", known officially today as internet, for the purpose of transferring data. Such transfers happen whether between entities, machines, individuals '
    "A cloud, in terms relating to technology's use of cloud infrastructure, refers to internet-connected virtual facilities used primarily by businesses for processing applications or databases without the possession or ownership of u"
temperature=2.0, top_p=0.9:
    'A cloud refers to a computing service that allows users to access and use resources (such as servers, storage, and applications) over the internet. Users can deploy and manage software, and scale their computing resources on-deman'
    'A cloud is an abstract representation of remote computer resources, including hardware, software, and services, that can be accessed over the internet.'</code></pre>
<p>At 2.0 with no cut, the answers drift: a cloud becomes “the "pipe", known officially today as internet”. With <code>top_p=0.9</code> at the same temperature, the answers stay clear. This is why top-p is a useful safety net when you use a high temperature.</p>
<h3>Which settings can you use where?</h3>
<p>Not every API has every setting. The OpenAI API (also on Ollama's <code>/v1</code>) has <code>temperature</code>, <code>top_p</code>, <code>frequency_penalty</code> and <code>presence_penalty</code>, but <strong>no</strong> <code>top_k</code>. Ollama's own API (<code>/api/chat</code>) has more options, such as <code>top_k</code>, <code>min_p</code> and <code>repeat_penalty</code>. This example uses only the Python standard library:</p>
<pre class="output" data-lang="python"><code>import json, urllib.request
<span></span>
def ask_native(question, **options):
    """Ollama's own API (/api/chat). It accepts more sampling options than /v1."""
    body = json.dumps({"model": MODEL, "stream": False, "options": options,
                       "messages": [{"role": "user", "content": question}]}).encode()
    req = urllib.request.Request("http://localhost:11434/api/chat", data=body,
                                 headers={"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req))["message"]["content"].strip()
<span></span>
for k in [1, 40]:
    answers = [ask_native(q2, temperature=1.5, top_k=k, num_predict=15) for _ in range(5)]
    print(f"top_k={k}: {len(set(answers))} different -&gt;", answers)</code></pre>
<pre class="output" data-lang="text"><code>top_k=1: 1 different -&gt; ['"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"', '"Espresso Vue Hanoi"']
top_k=40: 5 different -&gt; ['"Brewing Nostalgia"', 'Café Sunrise Hanoi', 'Beanstalk Hanoi Coffee Hub', '"Mocha Vibe Roast"', '"The Bean Explorer Hanoi"']</code></pre>
<p>Even at <code>temperature=1.5</code>, <code>top_k=1</code> keeps only the top token, so it works like greedy decoding: five times the same name, the same name as at <code>temperature=0</code> in section 3.</p>
<h3>Other settings you will see</h3>
<ul>
  <li><strong>Min-p:</strong> keep tokens whose probability is at least a fraction of the top token's probability (for example 0.05 × the top one). A newer alternative to top-p, available in llama.cpp, vLLM and Ollama's own API.</li>
  <li><strong>Frequency and presence penalties</strong> (OpenAI API) and <strong>repeat penalty</strong> (Ollama, llama.cpp): lower the logits of tokens that already appeared, to reduce repeating.</li>
</ul>
<p class="note">Libraries do not all apply these steps in the same order, so the same numbers can give slightly different results in different tools. Also, some reasoning models (LLM Basics - 10) only allow their default settings.</p>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>6. Which settings should you use?</h2>
<table>
  <thead><tr><th>Task</th><th>Suggested start</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td>Extraction, classification, JSON</td><td>Temperature 0</td><td>You want the most likely answer, the same every time.</td></tr>
    <tr><td>Factual Q&amp;A, code</td><td>Temperature 0–0.3</td><td>Small changes are fine; mistakes are not.</td></tr>
    <tr><td>General chat</td><td>Temperature 0.7, top-p 0.9–1</td><td>Natural and a little varied.</td></tr>
    <tr><td>Brainstorming, stories</td><td>Temperature 0.9–1.2, top-p 0.9–0.95</td><td>Many different ideas; top-p stops the worst ones.</td></tr>
  </tbody>
</table>
<ul>
  <li>Change <strong>either</strong> temperature <strong>or</strong> top-p, not both at once, so you know which one caused a change. This is common advice from API providers.</li>
  <li>When you test settings, ask the same question <strong>several times</strong>, as in section 3. One answer tells you nothing about randomness.</li>
  <li>The best numbers depend on the model. Use the table as a start, then measure on your own task.</li>
</ul>
</section>
<section class="chapter" id="section-7" data-level="nice">
<h2>7. Try it yourself</h2>
<ol>
  <li>In section 3, step 1, print the probabilities for <code>T = 0.1</code> and <code>T = 5</code>. What happens to the bars at each extreme? Which strategy does each one look like?</li>
  <li>Change the logits so that “mat” and “floor” have the same logit. What does greedy decoding pick now, and why? (Hint: look at how <code>max()</code> breaks ties.)</li>
  <li>In section 4, find the smallest <code>top_p</code> that still keeps “bed” in the unsure example. Check your answer with the probabilities from section 1 before you run the code.</li>
  <li>With the real model, ask for a coffee shop name ten times at <code>temperature=0.8</code> with <code>top_p=1.0</code>, then with <code>top_p=0.5</code>. Count the different answers in each case.</li>
  <li>Ask the model to write a 150-word story at <code>temperature=0</code>, then at <code>temperature=1.0</code>. Which one repeats words or phrases more? Count them.</li>
</ol>
</section>
<section class="chapter" id="section-8" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>The model outputs <strong>logits</strong>, one per token; <strong>softmax</strong> turns them into probabilities that add up to 1.</li>
  <li><strong>Greedy</strong> decoding (temperature 0) takes the top token: predictable, but can be dull and repetitive.</li>
  <li><strong>Temperature</strong> divides the logits before softmax: T &lt; 1 sharpens, T &gt; 1 flattens. It never changes the order.</li>
  <li><strong>Top-k</strong> keeps a fixed number of tokens; <strong>top-p</strong> keeps just enough tokens to reach probability p, so it adapts to how sure the model is.</li>
  <li>Use temperature 0 for facts and structure, higher for creative work, and top-p as a safety net at high temperatures.</li>
</ul>
</section>
