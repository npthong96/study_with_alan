---
title: "Count the Token Tax and Size the KV Cache"
description: "Small practice for Lesson 1: compare Vietnamese and English token counts across three tokenizers, predict KV cache memory and check it on a real model, and see how a base model differs from an instruct model."
date: 2026-12-13
topic: "LLM Basics"
num: 5
kind: "practice"
label: "Practice - Lesson 1"
tags:
  - "LLM Basics"
readingTime: 10
intro: "This short practice puts Lesson 1 (LLM Basics - 1 to 5) together. You measure how many more tokens Vietnamese needs, predict how much memory a long context costs and check the number on a real model, and see what the training steps change. It takes about one to two hours on your own machine."
objectives:
  - "Count tokens with tiktoken and Hugging Face tokenizers and compute the Vietnamese token tax."
  - "Compute KV cache memory from a model config and check it on a real model."
  - "Explain the difference between a base model and an instruct model from your own outputs."
---

<section class="chapter" id="section-1">
<h2>1. The task</h2>
<p>You will answer three questions with your own numbers:</p>
<ol>
  <li><strong>Token tax:</strong> how many more tokens does Vietnamese need than English, for different tokenizers? (LLM Basics - 1)</li>
  <li><strong>Memory:</strong> how much GPU memory does the KV cache of <code>Qwen2.5-7B</code> need at 4K, 32K and 128K tokens? (LLM Basics - 2 and 4)</li>
  <li><strong>Training steps:</strong> what changes when you give the same question to a base model and to its instruct version? (LLM Basics - 3)</li>
</ol>
<p><strong>Libraries:</strong> <code>pip install tiktoken transformers torch</code>. The models used here are small and free to download from Hugging Face. A GPU helps but is not needed for parts 1 and 2.</p>
<p>Write 10 pairs of Vietnamese sentences and their English translations: short and long, everyday and technical, with and without numbers. Here are three to start:</p>
<pre class="output" data-lang="python"><code>PAIRS = [
    ("Hôm nay trời mưa rất to.", "It is raining very hard today."),
    ("Tôi muốn đặt một bàn cho bốn người lúc bảy giờ tối.", "I want to book a table for four people at seven p.m."),
    ("Giao hàng nhanh nhưng sản phẩm bị trầy xước.", "Delivery was fast but the product was scratched."),
]</code></pre>
</section>
<section class="chapter" id="section-2">
<h2>2. Steps</h2>
<ol>
  <li>Count the tokens of every sentence with three tokenizers: OpenAI's <code>o200k_base</code> (with <code>tiktoken</code>), <code>Qwen/Qwen2.5-7B-Instruct</code> and <code>microsoft/Phi-3.5-mini-instruct</code> (with <code>AutoTokenizer</code>). For each tokenizer, compute the <strong>token tax</strong> = Vietnamese tokens ÷ English tokens.</li>
  <li>Print the tokens of one Vietnamese word, such as <em>trầy xước</em>, for each tokenizer. Which tokenizer keeps Vietnamese syllables whole, and which one breaks them into bytes?</li>
  <li>Write a function that reads a model config with <code>AutoConfig</code> and returns the <strong>KV cache bytes per token</strong>. Use it to fill a table for <code>Qwen/Qwen2.5-7B</code> at 4K, 32K and 128K tokens in 16-bit numbers.</li>
  <li>Check your formula on a real model: run <code>Qwen/Qwen2.5-0.5B</code> on 4,096 tokens with <code>use_cache=True</code>, add up the size of the cache tensors, and compare with your prediction.</li>
  <li>Ask <em>"Thủ đô của Việt Nam là gì?"</em> to <code>Qwen/Qwen2.5-0.5B</code> (base, plain text) and to <code>Qwen/Qwen2.5-0.5B-Instruct</code> (with its chat template). Use greedy decoding and 40 new tokens.</li>
  <li>Write five lines: the token tax of each tokenizer, what it means for cost and context length, the KV cache memory at 128K, and what SFT and RLHF/DPO changed in the instruct model.</li>
</ol>
</section>
<section class="chapter" id="section-3">
<h2>3. Hints</h2>
<ul>
  <li>Count tokens with <code>tok.encode(text, add_special_tokens=False)</code>, so special tokens are not added to the count.</li>
  <li><code>tok.tokenize()</code> on a byte-level tokenizer (Qwen, GPT) shows strange symbols like <code>áº§y</code>. These are UTF-8 bytes. To see readable pieces, decode one id at a time: <code>[tok.decode([i]) for i in ids]</code>.</li>
  <li>KV cache per token = 2 (K and V) × layers × <strong>KV heads</strong> × head size × bytes per number. Use <code>num_key_value_heads</code>, not <code>num_attention_heads</code>: Qwen uses grouped-query attention, so it stores far fewer KV heads.</li>
  <li>Head size is <code>head_dim</code> in the config, or <code>hidden_size // num_attention_heads</code> if there is no <code>head_dim</code>.</li>
  <li>In recent <code>transformers</code> versions the cache is a <code>DynamicCache</code>. Each item in <code>cache.layers</code> has <code>.keys</code> and <code>.values</code> tensors.</li>
  <li>A base model was only pretrained: it continues text the way the internet does. Do not use a chat template for it.</li>
</ul>
</section>
<section class="chapter" id="section-4">
<h2>4. Check yourself</h2>
<p>You are done when you have:</p>
<ul>
  <li>a table with one row per tokenizer: Vietnamese tokens, English tokens, token tax;</li>
  <li>a KV cache table for Qwen2.5-7B, and one measured number that matches your prediction;</li>
  <li>the two outputs of the base and instruct models, and your explanation.</li>
</ul>
<p>What to expect (from one run on an RTX 4050 laptop):</p>
<ul>
  <li>The token tax was about 1.3× for <code>o200k_base</code> and Qwen, but about 2.4× for Phi-3.5, whose small 32K vocabulary breaks Vietnamese into bytes.</li>
  <li>Qwen2.5-7B needs 56 KiB per token: about 0.22 GiB at 4K, 1.75 GiB at 32K and 7 GiB at 128K. That is more than many laptop GPUs have, and it comes on top of the model weights.</li>
  <li>For Qwen2.5-0.5B, the prediction and the measurement were both 48.0 MiB at 4,096 tokens.</li>
  <li>The base model continued the question like a news website title (<em>"- Tin tức - 24h.vn…"</em>). The instruct model answered <em>"Hà Nội"</em>, but then drifted into Chinese and made up facts. Such a tiny model has learned the answer format but still knows little. Keep this in mind for LLM Basics - 8.</li>
</ul>
</section>
<section class="chapter" id="section-5">
<h2>5. Solution sketch</h2>
<p>Try it yourself first. Open this only if you get stuck.</p>
<details class="lab">
  <summary>Show a solution sketch</summary>
<pre class="output" data-lang="python"><code>import tiktoken
import torch
from transformers import AutoConfig, AutoModelForCausalLM, AutoTokenizer
<span></span>
# --- 1. Token tax ---
openai_enc = tiktoken.get_encoding("o200k_base")
hf = {name: AutoTokenizer.from_pretrained(name)
      for name in ["Qwen/Qwen2.5-7B-Instruct", "microsoft/Phi-3.5-mini-instruct"]}
<span></span>
def count(name: str, text: str) -&gt; int:
    if name == "o200k_base":
        return len(openai_enc.encode(text))
    return len(hf[name].encode(text, add_special_tokens=False))
<span></span>
for name in ["o200k_base", *hf]:
    vi = sum(count(name, v) for v, _ in PAIRS)
    en = sum(count(name, e) for _, e in PAIRS)
    print(f"{name:34} vi={vi:4}  en={en:4}  tax={vi / en:.2f}x")
<span></span>
# --- 2. KV cache ---
def kv_bytes_per_token(name: str, bytes_per_value: int = 2) -&gt; int:
    c = AutoConfig.from_pretrained(name)
    head_dim = getattr(c, "head_dim", None) or c.hidden_size // c.num_attention_heads
    return 2 * c.num_hidden_layers * c.num_key_value_heads * head_dim * bytes_per_value
<span></span>
per_tok = kv_bytes_per_token("Qwen/Qwen2.5-7B")
for n in [4_096, 32_768, 131_072]:
    print(f"{n:&gt;7} tokens -&gt; {n * per_tok / 2**30:.2f} GiB")
<span></span>
name, n = "Qwen/Qwen2.5-0.5B", 4_096
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float16).to("cuda")
ids = torch.randint(100, 20_000, (1, n), device="cuda")   # random tokens are fine here
with torch.no_grad():
    cache = model(ids, use_cache=True).past_key_values
measured = sum(l.keys.numel() * l.keys.element_size() + l.values.numel() * l.values.element_size()
               for l in cache.layers)
print(f"predicted {n * kv_bytes_per_token(name) / 2**20:.1f} MiB, measured {measured / 2**20:.1f} MiB")
<span></span>
# --- 3. Base vs. instruct ---
QUESTION = "Thủ đô của Việt Nam là gì?"
<span></span>
def generate(name: str, use_chat: bool) -&gt; str:
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float16).to("cuda")
    text = (tok.apply_chat_template([{"role": "user", "content": QUESTION}],
                                    tokenize=False, add_generation_prompt=True)
            if use_chat else QUESTION)
    ids = tok(text, return_tensors="pt").to("cuda")
    out = model.generate(**ids, max_new_tokens=40, do_sample=False)
    return tok.decode(out[0, ids["input_ids"].shape[1]:], skip_special_tokens=True)
<span></span>
print("BASE    :", generate("Qwen/Qwen2.5-0.5B", use_chat=False))
print("INSTRUCT:", generate("Qwen/Qwen2.5-0.5B-Instruct", use_chat=True))</code></pre>
<p>On a machine without a GPU, change <code>"cuda"</code> to <code>"cpu"</code> and <code>torch.float16</code> to <code>torch.float32</code>. It is slower but works for these small models.</p>
</details>
</section>
