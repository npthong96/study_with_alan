---
title: "Reading Log-probabilities to Measure Confidence"
description: "What log-probabilities are, how to get them from an API, how to use them as confidence scores, and where they mislead."
date: 2026-12-11
topic: "LLM Basics"
num: 9
optional: true
tags:
  - "LLM Basics"
readingTime: 15
intro: "<strong>Optional.</strong> This page is about reading the model's confidence. You can skip it and still build agents; read it when you want to go deeper. Every token the model writes was chosen with some probability. Many APIs can return these numbers as <strong>log-probabilities</strong> (logprobs). They let you see how sure the model was, token by token. Used carefully, they work like the confidence scores you know from object detection."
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
---

      <section class="chapter" id="section-1" data-level="nice">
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
      <section class="chapter" id="section-2" data-level="nice">
      <h2>2. Getting logprobs</h2>
      <p>OpenAI-style APIs return them when you ask (<code>logprobs=True</code>), and can also return the top alternatives at each position (<code>top_logprobs</code>, for example 5). Local tools like llama.cpp and vLLM support this too. Not every API returns logprobs, so check before you design around them.</p>
<pre class="output" data-lang="python"><code>import math
<span></span>
resp = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Is this review positive? Answer Yes or No.\n\nGreat phone, battery lasts two days."}],
    max_tokens=1, logprobs=True, top_logprobs=2,
)
for alt in resp.choices[0].logprobs.content[0].top_logprobs:
    print(alt.token, round(math.exp(alt.logprob), 3))   # e.g. Yes 0.998, No 0.002</code></pre>
      </section>
      <section class="chapter" id="section-3" data-level="nice">
      <h2>3. Seeing confidence token by token</h2>
      <p>If you mark the tokens whose logprob is below a threshold, you will usually see where the uncertainty is: not in common words, but in the <em>facts</em> (names, numbers, dates).</p>
      <h3>Sequence scores</h3>
      <ul>
        <li><strong>Sum of logprobs:</strong> log probability of the whole answer. Longer answers always get lower sums, so do not compare answers of different lengths this way.</li>
        <li><strong>Average logprob:</strong> sum ÷ number of tokens. Fairer across lengths.</li>
        <li><strong>Perplexity:</strong> <code>e<sup>−average logprob</sup></code>. Roughly "how many choices the model was choosing between". 1 means fully sure.</li>
      </ul>
      </section>
      <section class="chapter" id="section-4" data-level="nice">
      <h2>4. Useful applications</h2>
      <ul>
        <li><strong>Classification with confidence:</strong> ask for a one-token label (Yes/No, A/B/C) and read its probability. Send low-confidence cases to a person.</li>
        <li><strong>Find risky spans:</strong> highlight low-probability tokens in an answer, especially numbers and names, and verify them.</li>
        <li><strong>Rank candidates:</strong> score several possible answers by average logprob.</li>
        <li><strong>Autocomplete:</strong> only show a suggestion when the model is confident enough.</li>
      </ul>
      </section>
      <section class="chapter" id="section-5" data-level="nice">
      <h2>5. Limits: confidence is not truth</h2>
      <p>CV comparison: a detector's score of 0.9 does not mean "90% of these boxes are correct" unless the model is <strong>calibrated</strong>. You have probably used temperature scaling or a precision–recall curve to choose a threshold. The same thinking applies here:</p>
      <ul>
        <li><strong>Calibration:</strong> base models are often fairly well calibrated, but post-training (RLHF) can make probabilities over-confident. Measure on your own labeled data before you trust a threshold.</li>
        <li><strong>Many ways to say one thing:</strong> "1889", "in 1889" and "the year 1889" split the probability between them. Each looks less sure, even if the model is sure about the fact. Researchers group answers by meaning to fix this (<em>semantic entropy</em>).</li>
        <li><strong>Confident mistakes:</strong> a model can give a wrong, well-known-sounding answer with high probability (LLM Basics - 7).</li>
      </ul>
      </section>
      <section class="chapter" id="section-6" data-level="must">
      <h2>Key takeaways</h2>
      <ul>
        <li><code>logprob = ln(p)</code>; 0 is certain, more negative is less sure.</li>
        <li>Add logprobs to score a sequence; use the average or perplexity to compare different lengths.</li>
        <li>Use them for classification confidence, risky-span detection and ranking.</li>
        <li>Like detector scores, they need <strong>calibration</strong> on your own data, and token probability is not the same as factual truth.</li>
      </ul>
      </section>
