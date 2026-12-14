---
title: "Few-shot Prompting: Teaching by Example"
description: "How to show the model a few solved examples as user and assistant messages, how to choose good examples, and the mistakes that make few-shot prompts worse."
date: 2026-12-14
topic: "LLM in Practice"
num: 2
tags:
  - "LLM in Practice"
  - "Prompting"
readingTime: 10
intro: "Some rules are easier to show than to explain. A <strong>few-shot prompt</strong> gives the model a few solved examples before the real input. The model copies the pattern: the labels, the format and the hard cases. In this lesson you add examples to the support inbox classifier and learn how to pick examples that help."
objectives:
  - "Add few-shot examples as user and assistant messages."
  - "Choose examples that cover every label and the hard cases."
  - "Avoid examples that leak into the answer or bias the labels."
quiz:
  - question: "How are few-shot examples best sent to a chat model?"
    options:
      - "As pairs of user and assistant messages before the real input"
      - "As a second system message after the input"
      - "In the model name"
      - "As tool results"
    answer: 0
    explanation: "Each example is a user message (the input) followed by an assistant message (the answer you want). The model then continues the same pattern for the real input."
  - question: "Your five examples are all \"refund\" messages. What is the risk?"
    options:
      - "None; more examples are always better"
      - "The model leans towards answering \"refund\" too often"
      - "The prompt becomes invalid JSON"
      - "The model forgets the system prompt"
    answer: 1
    explanation: "Examples act like training data for one call. If one label is overrepresented, the model picks it more often. Cover every label, and balance them."
  - question: "Which example teaches the model the most?"
    options:
      - "An easy message that the model already gets right"
      - "A hard message near the border between two labels, with the correct label"
      - "A very long message"
      - "A message in a language you will never see"
    answer: 1
    explanation: "Easy examples add little. A hard case with its correct label shows the model where the border between labels is."
---

<section class="chapter" id="section-1" data-level="must">
<h2>1. Show, don't only tell</h2>
<p>In the last lesson the system prompt described each label in one line. That works for most messages. But some borders are hard to describe in words, for example "a broken item is <code>refund</code>, but a question about how to use it is <code>product</code>". It is easier to <strong>show</strong> one solved example of each.</p>
<p>With no examples, a prompt is <strong>zero-shot</strong>. With one, it is one-shot; with a few (usually 2 to 8), it is <strong>few-shot</strong>. The model does not learn in the training sense: its weights do not change. It only sees the pattern in the context and continues it.</p>
</section>
<section class="chapter" id="section-2" data-level="must">
<h2>2. Examples as messages</h2>
<p>Send each example as a <code>user</code> message (the input) followed by an <code>assistant</code> message (the answer you want). You write the assistant messages yourself; the model sees them as its own earlier answers and keeps the same style. You first did this in Setup - Ollama, exercise 3.</p>
<pre class="output" data-lang="python"><code># chat() and STRONG are from LLM in Practice - 1
EXAMPLES = [
    ("Shipper làm vỡ cái ly, tôi muốn được hoàn tiền.", "refund"),
    ("Máy xay này có xay được đá không?", "product"),
    ("Đơn hàng giao chậm 3 ngày rồi.", "delivery"),
    ("Tôi quên mật khẩu, làm sao lấy lại?", "account"),
    ("Shop ơi cho mình hỏi thăm sức khỏe nha :)", "other"),
]
<span></span>
def few_shot_messages(system: str, examples: list[tuple[str, str]], message: str) -&gt; list[dict]:
    messages = [{"role": "system", "content": system}]
    for text, label in examples:
        messages += [{"role": "user", "content": text},
                     {"role": "assistant", "content": label}]
    messages.append({"role": "user", "content": message})
    return messages
<span></span>
hard = "Tai nghe mới mua 2 ngày đã không sạc được pin."
print("zero-shot:", chat([{"role": "system", "content": STRONG},
                          {"role": "user", "content": hard}]))
print("few-shot: ", chat(few_shot_messages(STRONG, EXAMPLES, hard)))</code></pre>
<p>Example output; yours will differ. Run the code and compare.</p>
<pre class="output" data-lang="text"><code>zero-shot: product
few-shot:  refund</code></pre>
<p>"The headphones stopped charging after 2 days" is a hard case. Your shop's rule says a broken new item is a <code>refund</code>. The example about the broken glass showed that rule; the descriptions alone did not.</p>
<p class="note"><strong>Why messages and not one long text?</strong> You could paste the examples into the system prompt as text. That also works, but separate messages make the format very clear, and the model answers in exactly the same short form as the example answers.</p>
</section>
<section class="chapter" id="section-3" data-level="must">
<h2>3. How to choose good examples</h2>
<ul>
  <li><strong>Cover every label</strong>, at least once. A label with no example is picked less often.</li>
  <li><strong>Balance them.</strong> If 4 of 6 examples are <code>refund</code>, the model leans towards <code>refund</code>.</li>
  <li><strong>Pick hard cases</strong> near the borders, not easy ones. The model already gets easy messages right.</li>
  <li><strong>Look like the real input:</strong> same language mix, same length, same typos. If real messages mix Vietnamese and English, so should the examples.</li>
  <li><strong>Exactly the output format you want.</strong> The model copies it: if one example answer says "Refund.", you will get capital letters and dots.</li>
  <li><strong>Keep them out of your test set.</strong> If an example is also a test item, the score is too good to be true (lesson 5).</li>
</ul>
<p>How many? Start with one per label. More examples cost tokens on <strong>every</strong> call (LLM Basics - 14), so add more only when a test shows they help.</p>
</section>
<section class="chapter" id="section-4" data-level="nice">
<h2>4. When few-shot hurts</h2>
<ul>
  <li><strong>Copying content:</strong> for writing tasks (for example "draft a reply"), the model may copy words and facts from the examples into a new answer. Use examples that are clearly different from each other, or describe the style instead.</li>
  <li><strong>Order effects:</strong> the last example has a little more pull than the first. Mix the labels; do not put all examples of one label at the end.</li>
  <li><strong>Reasoning models:</strong> they often do as well or better with a clear zero-shot prompt (LLM Basics - 10). Test both.</li>
</ul>
</section>
<section class="chapter" id="section-5" data-level="must">
<h2>5. Try it yourself</h2>
<div class="note">
<p><strong>Useful APIs</strong></p>
<ul>
  <li><code>chat(messages)</code>: send messages, get the answer text (LLM in Practice - 1).</li>
  <li><code>{"role": "assistant", "content": ...}</code>: an answer the model gave earlier, or one you wrote as an example (Setup - Ollama).</li>
  <li><code>few_shot_messages(system, examples, message)</code>: builds the list from section 2.</li>
</ul>
</div>
<ol>
  <li>Write five hard messages of your own (each between two labels). Compare zero-shot and few-shot on them.</li>
  <li>Replace <code>EXAMPLES</code> with five <code>refund</code> examples only. On ten mixed messages, how often does the model now answer <code>refund</code>?</li>
  <li>Change one example answer to <code>"Refund."</code>. Do the other answers change format too?</li>
</ol>
<details class="lab">
  <summary>Hint for exercise 2</summary>
  <div class="demo"><p>Count with a dictionary: <code>counts[label] = counts.get(label, 0) + 1</code>. Compare with the counts from the balanced examples.</p></div>
</details>
</section>
<section class="chapter" id="section-6" data-level="must">
<h2>Key takeaways</h2>
<ul>
  <li>Few-shot = a few solved examples, sent as user/assistant pairs before the real input.</li>
  <li>Good examples cover every label, are balanced, are hard cases, look like real input and use the exact output format.</li>
  <li>Examples cost tokens on every call. Add them when a test shows they help.</li>
  <li>Never use an example as a test item.</li>
</ul>
</section>
