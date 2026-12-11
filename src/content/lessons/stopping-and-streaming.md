---
title: "Stop Sequences, Max Tokens and Streaming Output"
description: "How an LLM knows when to stop, what max tokens and stop sequences do, how to check why output ended, and how streaming works."
date: 2026-12-11
topic: "LLM Basics"
num: 7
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
references:
  - "OpenAI. <a href=\"https://platform.openai.com/docs/api-reference/chat\">Chat Completions API reference</a>: <code>max_tokens</code>, <code>stop</code>, <code>stream</code> and <code>finish_reason</code>."
  - "Anthropic. <a href=\"https://docs.anthropic.com/en/docs/build-with-claude/streaming\">Streaming Messages</a> and <code>stop_reason</code> values."
  - "MDN. <a href=\"https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events\">Server-sent events</a>."
---

      <section class="chapter" id="section-1">
      <h2>1. Three ways to stop</h2>
      <ol>
        <li><strong>End token.</strong> The model itself predicts a special token that means "my turn is finished" (often called EOS, or end-of-turn). It learned this from the chat template during SFT (LLM Basics - 3). This is the normal, clean ending.</li>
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
      <p>Try it. Change the limit and the stop sequence, then run the (pre-written) generation:</p>
      <details class="lab">
        <summary>Interactive lab — max tokens and stop sequences</summary>
      <div class="demo" id="stop-demo">
        <div class="calc-grid">
          <label>Max tokens: <output id="st-max-out"></output><input type="range" id="st-max" min="1" max="40" step="1" value="40" /></label>
          <label>Stop sequence <input type="text" id="st-seq" value="" placeholder='e.g. "3." or "Paris"' /></label>
        </div>
        <div class="demo-row"><button class="btn" type="button" id="st-run">Run</button></div>
        <pre class="output" id="st-out" aria-live="polite"></pre>
        <p class="result" id="st-reason"></p>
      </div>
      </details>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Streaming</h2>
      <p>Without streaming, the API waits until the whole answer is finished, then sends it at once. With <strong>streaming</strong>, the server sends each small piece (one or a few tokens) as soon as it is ready. Most APIs use <em>Server-Sent Events</em> (SSE): one HTTP response that stays open and delivers many small messages.</p>
      <ul>
        <li><strong>What it improves:</strong> the user sees the first words after the <em>time to first token</em> (TTFT), not after the whole answer. The app feels much faster.</li>
        <li><strong>What it does not improve:</strong> the total time to finish is about the same.</li>
        <li><strong>Extra work:</strong> your code must join the pieces, handle errors in the middle of a stream, and read the finish reason and token usage from the last messages.</li>
      </ul>
      <details class="lab">
        <summary>Interactive lab — streaming vs. waiting</summary>
      <div class="demo" id="stream-demo">
        <div class="calc-grid">
          <label>Time to first token (s): <output id="sd-ttft-out"></output><input type="range" id="sd-ttft" min="0.2" max="3" step="0.1" value="0.8" /></label>
          <label>Speed (tokens/s): <output id="sd-speed-out"></output><input type="range" id="sd-speed" min="5" max="60" step="5" value="20" /></label>
        </div>
        <div class="demo-row"><button class="btn" type="button" id="sd-run">Send the same prompt twice</button></div>
        <div class="two-col">
          <div><p class="demo-head">Streaming</p><pre class="output" id="sd-a"></pre><p class="stat" id="sd-a-info"></p></div>
          <div><p class="demo-head">No streaming</p><pre class="output" id="sd-b"></pre><p class="stat" id="sd-b-info"></p></div>
        </div>
      </div>
      </details>
      <h3>Code: streaming with an OpenAI-compatible client</h3>
      <p>This works with OpenAI and also with local servers like Ollama, llama.cpp and vLLM, which you will meet in Lesson 3:</p>
<pre class="output"><code>from openai import OpenAI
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
<script>
// Pre-written tokens for the demo (words stand in for tokens).
const tokens = "The three largest cities in France are : 1. Paris , 2. Marseille , 3. Lyon . Paris is the capital and the largest city , with about 2 million people in the city itself . <end>".split(" ");
// ---- Demo 1: max tokens and stop sequences ----
const maxIn = document.getElementById("st-max"), seqIn = document.getElementById("st-seq");
function joinTokens(list) {
  return list.join(" ").replace(/ ([,.:])/g, "$1");
}
function runStop() {
  const max = Number(maxIn.value), seq = seqIn.value;
  document.getElementById("st-max-out").textContent = max;
  const out = [];
  let reason = "max_tokens";
  for (const t of tokens) {
    if (t === "<end>") { reason = "end_turn"; break; }
    if (out.length >= max) break;
    const text = joinTokens([...out, t]);
    if (seq && text.includes(seq)) {
      reason = "stop_sequence";
      out.push(t);
      document.getElementById("st-out").textContent = text.slice(0, text.indexOf(seq));
      return showReason(reason, out.length);
    }
    out.push(t);
  }
  document.getElementById("st-out").textContent = joinTokens(out);
  showReason(reason, out.length);
}
function showReason(reason, n) {
  const text = {
    end_turn: "The model finished by itself. The answer is complete.",
    max_tokens: "Cut by max tokens. The answer is incomplete!",
    stop_sequence: "Stopped at the stop sequence (not included in the output).",
  }[reason];
  document.getElementById("st-reason").textContent = `finish reason: ${reason} (${n} tokens) — ${text}`;
}
document.getElementById("st-run").addEventListener("click", runStop);
maxIn.addEventListener("input", () => (document.getElementById("st-max-out").textContent = maxIn.value));
runStop();
// ---- Demo 2: streaming vs. no streaming (simulated timing) ----
const answer = tokens.filter((t) => t !== "<end>");
const ttftIn = document.getElementById("sd-ttft"), speedIn = document.getElementById("sd-speed");
let timers = [];
function labels() {
  document.getElementById("sd-ttft-out").textContent = ttftIn.value;
  document.getElementById("sd-speed-out").textContent = speedIn.value;
}
function runStream() {
  timers.forEach(clearTimeout);
  timers = [];
  const ttft = Number(ttftIn.value), speed = Number(speedIn.value);
  const total = ttft + (answer.length - 1) / speed;
  const a = document.getElementById("sd-a"), b = document.getElementById("sd-b");
  a.textContent = ""; b.textContent = "waiting…";
  document.getElementById("sd-a-info").textContent = "";
  document.getElementById("sd-b-info").textContent = "";
  answer.forEach((_, i) => {
    timers.push(setTimeout(() => {
      a.textContent = joinTokens(answer.slice(0, i + 1));
      if (i === 0) document.getElementById("sd-a-info").textContent = `First words after ${ttft.toFixed(1)} s…`;
      if (i === answer.length - 1) document.getElementById("sd-a-info").textContent = `First words after ${ttft.toFixed(1)} s, done after ${total.toFixed(1)} s.`;
    }, (ttft + i / speed) * 1000));
  });
  timers.push(setTimeout(() => {
    b.textContent = joinTokens(answer);
    document.getElementById("sd-b-info").textContent = `Nothing for ${total.toFixed(1)} s, then everything at once.`;
  }, total * 1000));
}
[ttftIn, speedIn].forEach((el) => el.addEventListener("input", labels));
document.getElementById("sd-run").addEventListener("click", runStream);
labels();
</script>
