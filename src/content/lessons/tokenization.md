---
title: "Tokenization: How LLMs Read Text"
description: "What tokens are, how BPE and SentencePiece work, and why Vietnamese text uses more tokens."
date: 2026-12-10
topic: "LLM Basics"
num: 1
tags:
  - "LLM Basics"
readingTime: 15
intro: "An LLM never sees letters or words. It sees <strong>tokens</strong>. In this lesson you learn what tokens are, how BPE and SentencePiece make them, and why Vietnamese text often needs more tokens than English."
objectives:
  - "Explain what a token is and why LLMs use subword tokens."
  - "Describe how BPE (Byte Pair Encoding) learns its vocabulary."
  - "Know the main idea of SentencePiece and byte-level BPE."
  - "Explain why Vietnamese text often costs more tokens, and why this matters."
quiz:
  - question: "Why do LLMs use subword tokens instead of whole words?"
    options:
      - "Because subwords are easier for people to read"
      - "To keep the vocabulary small while still handling rare and new words"
      - "Because neural networks can only read single letters"
      - "To make every language use the same number of tokens"
    answer: 1
    explanation: "Subwords are a middle way: common words stay as one token, and rare or new words are built from smaller known pieces."
  - question: "In BPE training, what happens in each step?"
    options:
      - "The rarest character is removed"
      - "Words are sorted by length"
      - "The most frequent pair of neighbor tokens is merged into a new token"
      - "Every word gets its own new token"
    answer: 2
    explanation: "BPE counts all neighbor pairs and merges the most common one. It repeats this until the vocabulary is big enough."
  - question: "Why does a byte-level BPE tokenizer never produce an \"unknown\" token?"
    options:
      - "Because any text can be written as a list of bytes, and all 256 bytes are in the vocabulary"
      - "Because it removes all unknown characters first"
      - "Because it only works with English"
      - "Because it uses a dictionary of every word in the world"
    answer: 0
    explanation: "It starts from the 256 possible byte values. Even a strange symbol can fall back to its bytes."
  - question: "Which is NOT a reason that Vietnamese often needs more tokens than English?"
    options:
      - "Letters with diacritics like \"ệ\" take more bytes in UTF-8"
      - "Tokenizers are often trained on mostly English text"
      - "Vietnamese syllables are separated by spaces"
      - "Vietnamese sentences always have more ideas than English sentences"
    answer: 3
    explanation: "The real reasons are training data, multi-byte diacritics, and space-separated syllables. The meaning itself is not bigger."
  - question: "\"ệ\" in NFC and \"ệ\" in NFD look the same. What should you do before sending Vietnamese text to a model?"
    options:
      - "Nothing, the model always sees them as the same"
      - "Normalize the text to one form, usually NFC"
      - "Remove all diacritics"
      - "Convert the text to uppercase"
    answer: 1
    explanation: "The two forms have different bytes, so they can become different tokens. Normalizing (usually to NFC) keeps things consistent."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. What is a token?</h2>
<p>A neural network works with numbers, not text. So before an LLM can read a sentence, we must cut the text into small pieces and give each piece a number. Each piece is a <strong>token</strong>. The list of all pieces the model knows is the <strong>vocabulary</strong>. Modern LLMs often have a vocabulary of about 32,000 to 200,000 tokens.</p>
<figure class="figure">
  <svg id="pipe" viewBox="0 0 640 170" role="img" aria-labelledby="pipe-title">
    <title id="pipe-title">Text is split into tokens, and each token becomes a number (ID).</title>
    <style>
      #pipe .b { fill: var(--accent-soft); stroke: var(--accent); }
      #pipe .t { fill: var(--text); font: 14px ui-monospace, monospace; }
      #pipe .l { fill: var(--muted); font: 12px system-ui, sans-serif; }
      #pipe .a { stroke: var(--accent); stroke-width: 2; marker-end: url(#arrow); }
    </style>
    <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" /></marker></defs>
    <text class="l" x="10" y="20">Text</text>
    <rect class="b" x="10" y="30" width="170" height="36" rx="6" />
    <text class="t" x="22" y="53">"I love cats"</text>
    <line class="a" x1="185" y1="48" x2="225" y2="48" />
    <text class="l" x="230" y="20">Tokens</text>
    <rect class="b" x="230" y="30" width="40" height="36" rx="6" /><text class="t" x="245" y="53">I</text>
    <rect class="b" x="276" y="30" width="62" height="36" rx="6" /><text class="t" x="284" y="53">␣love</text>
    <rect class="b" x="344" y="30" width="62" height="36" rx="6" /><text class="t" x="352" y="53">␣cats</text>
    <line class="a" x1="412" y1="48" x2="452" y2="48" />
    <text class="l" x="457" y="20">Token IDs (example numbers)</text>
    <rect class="b" x="457" y="30" width="170" height="36" rx="6" />
    <text class="t" x="470" y="53">[40, 1563, 8250]</text>
    <text class="l" x="10" y="110">␣ = a space. The space is usually part of the token that follows it.</text>
    <text class="l" x="10" y="132">Each ID points to one row in the embedding table. That vector is what the model really sees.</text>
    <text class="l" x="10" y="154">The ID numbers here are made up. Every tokenizer has its own numbers.</text>
  </svg>
  <figcaption>Figure 1. From text to token IDs.</figcaption>
</figure>
<h3>Why not use whole words or single letters?</h3>
<table>
  <thead><tr><th>Choice</th><th>Good</th><th>Bad</th></tr></thead>
  <tbody>
    <tr><td>One token per <strong>word</strong></td><td>Short sequences</td><td>The vocabulary becomes huge, and new words (names, typos) become "unknown".</td></tr>
    <tr><td>One token per <strong>character</strong></td><td>Tiny vocabulary, nothing is unknown</td><td>Sequences become very long, so the model is slow and expensive.</td></tr>
    <tr><td><strong>Subword</strong> tokens</td><td>Common words are one token; rare words are split into known pieces</td><td>Token counts differ between languages (see section 4).</td></tr>
  </tbody>
</table>
<p>LLMs use subword tokens. For example, a common word like <code>the</code> is one token, but a rare word like <code>tokenization</code> may become <code>token</code> + <code>ization</code>.</p>
</section>
<section class="chapter" id="section-2" data-level="nice">
<h2>2. BPE: Byte Pair Encoding</h2>
<p>BPE learns the vocabulary from a large amount of text. The idea is very simple:</p>
<ol>
  <li>Start with single characters as tokens.</li>
  <li>Count every pair of tokens that sit next to each other.</li>
  <li>Merge the most common pair into a new token, and add it to the vocabulary.</li>
  <li>Repeat until the vocabulary has the size you want.</li>
</ol>
<p>Later, when the tokenizer reads new text, it applies the same merges in the same order.</p>
<p>Notice: after a few merges, very common words like <code>low</code> and <code>newest</code> become single tokens, but rarer words stay in pieces. This is exactly how real tokenizers work, just with billions of words instead of a few.</p>
</section>
<section class="chapter" id="section-3" data-level="nice">
<h2>3. SentencePiece and byte-level BPE</h2>
<p>Real tokenizers add two useful ideas on top of BPE:</p>
<ul>
  <li><strong>SentencePiece</strong> (used by models like T5 and the first Llama models) works on raw text. It does not need the text to be split by spaces first, so it works for languages without spaces, like Chinese or Japanese. It shows a space as the symbol <code>▁</code>, so <code>"I love"</code> becomes <code>▁I</code> <code>▁love</code>.</li>
  <li><strong>Byte-level BPE</strong> (used by GPT models) starts from <em>bytes</em>, not characters. Any text in any language is just a list of bytes, so there is never an "unknown" token.</li>
</ul>
</section>
<section class="chapter" id="section-4" data-level="must">
<h2>4. Why Vietnamese uses more tokens</h2>
<p>The same meaning often needs more tokens in Vietnamese than in English. There are three main reasons:</p>
<ol>
  <li><strong>Training data.</strong> Most tokenizers learn from text that is mostly English. Common English words get their own tokens. Vietnamese gets fewer merges, so its words are cut into more pieces.</li>
  <li><strong>Diacritics take more bytes.</strong> In UTF-8, a plain letter like <code>a</code> is 1 byte, but <code>đ</code> is 2 bytes and <code>ệ</code> is 3 bytes. A byte-level tokenizer starts from these bytes, so there is more to merge.</li>
  <li><strong>Syllables are separated by spaces.</strong> A Vietnamese word like <code>học sinh</code> is two syllables with a space between them. Each syllable usually becomes at least one token.</li>
</ol>
<p>For example, <code>"hello"</code> is 5 characters and 5 UTF-8 bytes, but <code>"Việt"</code> is 4 characters and 6 bytes, because <code>ệ</code> needs 3 bytes.</p>
<p class="note"><strong>NFC vs NFD.</strong> A letter like <code>ệ</code> can be stored as one code point (NFC) or as <code>e</code> plus two combining marks (NFD). They look the same on screen, but a tokenizer sees different bytes and may give different tokens. Always normalize Vietnamese text (usually to NFC) before you send it to a model or build a search index.</p>
<h3>Why this matters</h3>
<ul>
  <li><strong>Cost:</strong> APIs charge per token. More tokens means a higher bill for the same message.</li>
  <li><strong>Context window:</strong> The model can hold a fixed number of tokens. Vietnamese text fills it faster.</li>
  <li><strong>Speed:</strong> The model writes one token at a time, so more tokens means slower answers.</li>
</ul>
<p>Newer models with larger vocabularies (for example 150,000+ tokens) usually handle Vietnamese better. When you choose a model, it is worth testing its token count on your own Vietnamese data.</p>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>LLMs read <strong>tokens</strong>, small pieces of text that each map to a number.</li>
  <li><strong>BPE</strong> builds the vocabulary by merging the most common pairs again and again.</li>
  <li><strong>SentencePiece</strong> works on raw text; <strong>byte-level BPE</strong> starts from bytes, so nothing is unknown.</li>
  <li>Vietnamese often needs more tokens: less training data, multi-byte diacritics, and space-separated syllables.</li>
  <li>More tokens means more cost, less room in the context window, and slower output. Normalize text to NFC.</li>
</ul>
</section>
