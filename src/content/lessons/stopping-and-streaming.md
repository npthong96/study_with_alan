---
title: "Stop Sequences, Max Tokens and Streaming Output"
description: "How an LLM knows when to stop, what max tokens and stop sequences do, how to check why output ended, and how streaming works."
date: 2026-12-11
topic: "LLM Basics"
num: 6
tags:
  - "LLM Basics"
readingTime: 15
intro: "A model writes one token at a time, in a loop. Something must end that loop. In this lesson you learn the three ways generation stops, how to tell which one happened, and how <strong>streaming</strong> shows the answer while it is still being written."
objectives:
  - "Name the three ways generation stops."
  - "Use max tokens and stop sequences correctly."
  - "Check the finish reason to detect cut-off answers."
  - "Explain how streaming works and what it does and does not improve."
quiz:
  - question: "Which is the normal, clean way for a model to finish an answer?"
    options:
      - "It reaches max tokens"
      - "It predicts a special end token"
      - "The server crashes"
      - "The user closes the browser"
    answer: 1
    explanation: "The model learned to output an end-of-turn token when its answer is complete."
  - question: "What does max tokens limit?"
    options:
      - "Only the input"
      - "Only the output"
      - "The size of the vocabulary"
      - "The number of users"
    answer: 1
    explanation: "Max tokens limits how many tokens the model may write. Input plus output must still fit in the context window."
  - question: "The finish reason is \"length\" and you asked for JSON. What should you do?"
    options:
      - "Use the JSON as it is"
      - "Treat the output as incomplete: retry with a larger limit or ask the model to continue"
      - "Lower the temperature to 2"
      - "Remove the system prompt"
    answer: 1
    explanation: "\"length\" means the output was cut by max tokens, so the JSON is very likely broken."
  - question: "Is the stop sequence usually included in the output?"
    options:
      - "Yes, always at the end"
      - "No, generation stops before it, so it is usually not included"
      - "It is included twice"
      - "Only in streaming mode"
    answer: 1
    explanation: "Most APIs stop as soon as the stop string would appear and do not return it."
  - question: "What does streaming improve?"
    options:
      - "The total time to finish the answer"
      - "The time until the user sees the first words"
      - "The quality of the answer"
      - "The price per token"
    answer: 1
    explanation: "Streaming shows tokens as soon as they are made. The first words appear sooner, but the total time is about the same."
---

      <section class="chapter" id="section-1">
      <h2>1. Three ways to stop</h2>
      <ol>
        <li><strong>End token.</strong> The model itself predicts a special token that means "my turn is finished" (often called EOS, or end-of-turn). It learned this during instruction training, when it saw many chats in this template (SFT; see the optional LLM Basics - 3). This is the normal, clean ending.</li>
        <li><strong>Max tokens.</strong> You set a limit on how many tokens the model may write. When it reaches the limit, generation stops, even in the middle of a word or sentence.</li>
        <li><strong>Stop sequence.</strong> You give one or more strings, for example <code>"\n\n"</code> or <code>"&lt;/answer&gt;"</code>. When the output would contain one, generation stops. The stop string itself is usually <em>not</em> included in the output.</li>
      </ol>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Max tokens</h2>
      <p>Max tokens limits only the <strong>output</strong>. The input plus the output must still fit in the context window (LLM Basics - 4). Reasons to set it:</p>
      <ul>
        <li><strong>Cost control:</strong> output tokens are often the most expensive part.</li>
        <li><strong>Latency control:</strong> fewer tokens means a faster answer.</li>
        <li><strong>Safety net:</strong> it stops a model that gets stuck in a loop.</li>
      </ul>
      <p class="note">Max tokens is a hard cut, not a request to be short. If you want a short answer, ask for it in the prompt ("answer in 2 sentences"), and use max tokens only as a safety limit. For reasoning models, the hidden thinking tokens usually count toward the limit too, so a small limit can leave no room for the answer.</p>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Always check the finish reason</h2>
      <p>The API response tells you why generation stopped. The names differ between providers:</p>
      <table>
        <thead><tr><th>Reason</th><th>OpenAI-style APIs</th><th>Anthropic API</th></tr></thead>
        <tbody>
          <tr><td>End token</td><td><code>stop</code></td><td><code>end_turn</code></td></tr>
          <tr><td>Max tokens</td><td><code>length</code></td><td><code>max_tokens</code></td></tr>
          <tr><td>Stop sequence</td><td><code>stop</code></td><td><code>stop_sequence</code></td></tr>
          <tr><td>Model called a tool</td><td><code>tool_calls</code></td><td><code>tool_use</code></td></tr>
        </tbody>
      </table>
      <p>A very common bug: the answer was cut by max tokens, but the program used it anyway. If you asked for JSON, a cut-off answer is broken JSON. So if the reason is <code>length</code> / <code>max_tokens</code>, treat the output as incomplete: retry with a bigger limit, or ask the model to continue.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Streaming</h2>
      <p>Without streaming, the API waits until the whole answer is finished, then sends it at once. With <strong>streaming</strong>, the server sends each small piece (one or a few tokens) as soon as it is ready. Most APIs use <em>Server-Sent Events</em> (SSE): one HTTP response that stays open and delivers many small messages.</p>
      <ul>
        <li><strong>What it improves:</strong> the user sees the first words after the <em>time to first token</em> (TTFT), not after the whole answer. The app feels much faster.</li>
        <li><strong>What it does not improve:</strong> the total time to finish is about the same.</li>
        <li><strong>Extra work:</strong> your code must join the pieces, handle errors in the middle of a stream, and read the finish reason and token usage from the last messages.</li>
      </ul>
      <h3>Code: streaming with an OpenAI-compatible client</h3>
      <p>This works with OpenAI and also with local servers like Ollama, llama.cpp and vLLM, which you will meet in Lesson 3:</p>
<pre class="output" data-lang="python"><code>from openai import OpenAI
<span></span>
client = OpenAI()  # or OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
stream = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Explain streaming in 2 sentences."}],
    max_tokens=200,
    stop=["\n\n"],
    stream=True,
)
for chunk in stream:
    if not chunk.choices:
        continue
    choice = chunk.choices[0]
    print(choice.delta.content or "", end="", flush=True)
    if choice.finish_reason:
        print("\nfinish reason:", choice.finish_reason)</code></pre>
      </section>
      <section class="chapter" id="section-5">
      <h2>Key takeaways</h2>
      <ul>
        <li>Generation stops at an <strong>end token</strong>, at <strong>max tokens</strong>, or at a <strong>stop sequence</strong>.</li>
        <li>Max tokens is a hard cut on output length; ask for short answers in the prompt instead.</li>
        <li>Always check the <strong>finish reason</strong>; a <code>length</code> stop means the answer is incomplete.</li>
        <li><strong>Streaming</strong> sends tokens as they are made: the first words appear sooner, but the total time stays the same.</li>
      </ul>
      </section>
