---
title: "JSON Mode and JSON Schema: Getting Data, Not Prose"
description: "Why programs need structured output, the difference between prompt-only JSON, JSON mode and JSON schema, and how to call each one from Python."
date: 2026-12-11
topic: "LLM in Practice"
num: 6
tags:
  - "LLM in Practice"
readingTime: 18
intro: "A person can read a friendly paragraph. A program cannot. When an LLM is one step in your software, you need its answer as <strong>data</strong>: fields with fixed names and types. In this lesson you learn the three ways to ask for JSON, what each one guarantees, and how to write a simple <strong>JSON Schema</strong>."
objectives:
  - "Explain why software needs structured output from an LLM."
  - "Compare prompt-only JSON, JSON mode and JSON schema output."
  - "Write a simple JSON Schema with types, enums, required fields and null."
  - "Call an OpenAI-compatible API (cloud or local Ollama) with JSON mode and with a schema."
quiz:
  - question: "What does JSON mode guarantee?"
    options:
      - "The output is valid JSON, but not that it has your fields"
      - "The output matches your schema exactly"
      - "The values in the output are correct"
      - "Nothing; it is only a hint"
    answer: 0
    explanation: "JSON mode makes sure the text parses as JSON. The keys, types and values can still be different from what you want."
  - question: "Your schema says priority is one of \"low\", \"normal\", \"high\". The model returns \"High\". Which check fails?"
    options:
      - "JSON parsing"
      - "The enum check in the schema"
      - "No check fails"
      - "The required-field check"
    answer: 1
    explanation: "The JSON is valid and the field exists, but enum values are compared exactly, and \"High\" is not \"high\"."
  - question: "Why is order_id given the type [\"string\", \"null\"]?"
    options:
      - "To make the output shorter"
      - "So the model can say \"not found\" with null instead of inventing an order number"
      - "Because JSON cannot store strings alone"
      - "To make parsing faster"
    answer: 1
    explanation: "If a field must always be a string, the model is pushed to fill it even when the text has no order number. Allowing null gives it an honest way out."
  - question: "An output passes the schema, but its category is \"delivery\" for a message that asks for a refund. What does this show?"
    options:
      - "The schema is wrong"
      - "A schema checks the shape of the data, not whether the values are true"
      - "JSON mode was not turned on"
      - "The model needs a higher temperature"
    answer: 1
    explanation: "Structured output fixes the format. To know if the values are right, you need tests on labeled examples."
  - question: "With OpenAI-style JSON mode (type json_object), what should your messages always include?"
    options:
      - "The word \"JSON\" and a description of the keys you want"
      - "A full JSON Schema"
      - "Three few-shot examples"
      - "Nothing extra"
    answer: 0
    explanation: "OpenAI's API rejects JSON mode if the messages do not mention JSON. And since JSON mode does not know your keys, you must describe them in the prompt."
references:
  - "OpenAI. <a href=\"https://platform.openai.com/docs/guides/structured-outputs\">Structured Outputs guide</a>. JSON mode, JSON schema and strict mode."
  - "JSON Schema. <a href=\"https://json-schema.org/understanding-json-schema\">Understanding JSON Schema</a>. A friendly reference for types, enum and required."
  - "Ollama. <a href=\"https://ollama.com/blog/structured-outputs\">Structured outputs</a>. Using a JSON schema with local models."
  - "vLLM. <a href=\"https://docs.vllm.ai/en/latest/features/structured_outputs.html\">Structured Outputs</a>. Schema-constrained output on your own server."
---

      <section class="chapter" id="section-1">
      <h2>1. Why software needs structured output</h2>
      <p>Imagine a support inbox. For each message you want three things: a <strong>category</strong>, a <strong>priority</strong> and the <strong>order number</strong>. Your code will use them to route the ticket. If you simply ask a chat model, you get something like this:</p>
<pre class="output"><code>Sure! This customer seems upset because their order (#A1234) arrived broken.
I would classify this as a refund request with high priority.</code></pre>
      <p>A person understands it at once. Your code does not. You would need regular expressions to find "refund", "high" and "A1234", and they break as soon as the model words things differently. What you really want is this:</p>
<pre class="output"><code>{"category": "refund", "priority": "high", "order_id": "A1234"}</code></pre>
      <p>This is <strong>structured output</strong>: the model fills in fields that your program already knows. It is the base for almost everything in the rest of this course: information extraction, tool calling (the model writes the arguments of a function as JSON), and agents.</p>
      <p>CV comparison: a detector does not answer "I think there is a dog on the left". It returns a fixed format: boxes, class ids and scores. Structured output gives an LLM the same kind of fixed "output head".</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Three levels of control</h2>
      <p>There are three ways to ask for JSON. Each one gives a stronger guarantee than the one before.</p>
      <table>
        <thead><tr><th>Level</th><th>How</th><th>Guarantees</th><th>Typical problems</th></tr></thead>
        <tbody>
          <tr><td>Prompt only</td><td>"Reply in JSON with keys …"</td><td>Nothing</td><td>Extra words, <code>```json</code> fences, trailing commas, missing keys</td></tr>
          <tr><td>JSON mode</td><td><code>response_format={"type": "json_object"}</code></td><td>Valid JSON syntax</td><td>Wrong key names, wrong types, missing fields</td></tr>
          <tr><td>JSON schema</td><td><code>response_format={"type": "json_schema", …}</code></td><td>Output matches your schema (with strict mode)</td><td>Values can still be wrong; not every provider supports every schema feature</td></tr>
        </tbody>
      </table>
      <p>How can an API <em>guarantee</em> the format? It controls the decoding step. At each token, it removes the tokens that would break the format, then samples from the rest. This is called <strong>constrained decoding</strong>, and it gets its own lesson (LLM in Practice - 8).</p>
      <p class="note">Big idea: the format can be guaranteed, the <em>content</em> cannot. A schema can force <code>"priority"</code> to be one of three words, but it cannot force the model to choose the right one.</p>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. JSON Schema in five minutes</h2>
      <p><strong>JSON Schema</strong> is a standard way to describe what a JSON object must look like. You only need a few keywords to start:</p>
      <ul>
        <li><code>type</code>: <code>"string"</code>, <code>"number"</code>, <code>"integer"</code>, <code>"boolean"</code>, <code>"object"</code>, <code>"array"</code> or <code>"null"</code>. A list like <code>["string", "null"]</code> means "either".</li>
        <li><code>properties</code>: the fields of an object, each with its own schema.</li>
        <li><code>required</code>: the fields that must be present.</li>
        <li><code>enum</code>: a closed list of allowed values.</li>
        <li><code>items</code>: the schema of each element in an array.</li>
        <li><code>additionalProperties: false</code>: no fields other than the ones you listed.</li>
        <li><code>description</code>: plain-English help. The model reads it, so it works like a small prompt.</li>
      </ul>
      <p>Here is the schema for our support ticket:</p>
<pre class="output"><code>{
  "type": "object",
  "properties": {
    "category": {"type": "string", "enum": ["refund", "delivery", "technical", "other"]},
    "priority": {"type": "string", "enum": ["low", "normal", "high"]},
    "order_id": {"type": ["string", "null"], "description": "Order number like A1234, or null if there is none"}
  },
  "required": ["category", "priority", "order_id"],
  "additionalProperties": false
}</code></pre>
      <p>Notice two design choices. First, <code>"other"</code> in the category list gives the model a safe answer when nothing fits. Second, <code>order_id</code> may be <code>null</code>, so the model does not have to invent an order number. Lesson LLM in Practice - 10 covers schema design in detail.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. The code: three ways to ask</h2>
      <p class="note"><strong>Libraries and APIs in this lesson:</strong> the <code>openai</code> Python SDK (<code>pip install openai</code>) and its <code>response_format</code> parameter. The same code works with OpenAI and with any server that speaks the same API: Ollama on your laptop (LLM Basics - 12) or vLLM on a GPU server (LLM Basics - 13). In this part of the course every example uses one small helper:</p>
<pre class="output"><code># pip install openai
from openai import OpenAI
<span></span>
# Local model with Ollama: free and private. Run `ollama pull qwen2.5:7b` first.
# For a cloud API instead: client = OpenAI() (reads OPENAI_API_KEY) and a cloud model name.
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
MODEL = "qwen2.5:7b"
<span></span>
def chat(messages, **kwargs):
    resp = client.chat.completions.create(
        model=MODEL, messages=messages, temperature=0, **kwargs
    )
    return resp.choices[0].message.content</code></pre>
      <h3>Level 1 and 2: prompt only, then JSON mode</h3>
<pre class="output"><code>import json
<span></span>
text = "Hi, my order #A1234 arrived broken. I want my money back as soon as possible!"
messages = [
    {"role": "system", "content":
        "You sort customer messages. Reply in JSON with the keys "
        "category (refund, delivery, technical or other), "
        "priority (low, normal or high) and order_id (or null)."},
    {"role": "user", "content": text},
]
<span></span>
raw = chat(messages)                                          # prompt only
raw = chat(messages, response_format={"type": "json_object"})  # JSON mode
data = json.loads(raw)   # with JSON mode this line will not fail...
print(data)              # ...but the keys are only as good as your prompt</code></pre>
      <h3>Level 3: JSON schema</h3>
<pre class="output"><code>schema = {
    "type": "object",
    "properties": {
        "category": {"type": "string", "enum": ["refund", "delivery", "technical", "other"]},
        "priority": {"type": "string", "enum": ["low", "normal", "high"]},
        "order_id": {"type": ["string", "null"],
                     "description": "Order number like A1234, or null if there is none"},
    },
    "required": ["category", "priority", "order_id"],
    "additionalProperties": False,
}
<span></span>
raw = chat(messages, response_format={
    "type": "json_schema",
    "json_schema": {"name": "ticket", "schema": schema, "strict": True},
})
ticket = json.loads(raw)
print(ticket["category"], ticket["priority"], ticket["order_id"])
# refund high A1234</code></pre>
      <p>Things to know:</p>
      <ul>
        <li><strong>Strict mode rules (OpenAI):</strong> every field must be listed in <code>required</code>, and every object needs <code>additionalProperties: false</code>. To make a field "optional", allow <code>null</code> instead of leaving it out.</li>
        <li><strong>Support differs.</strong> Ollama, vLLM, OpenAI and Gemini support JSON schema output, but not always the same keywords (for example <code>pattern</code> or <code>minLength</code>). Check your provider's docs before you depend on a keyword.</li>
        <li><strong>Still write a good prompt.</strong> The schema fixes the shape. The prompt and the field descriptions still decide how well the model fills it.</li>
        <li>In the next lesson you will write the schema as a Python class with <strong>Pydantic</strong> instead of by hand.</li>
      </ul>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. What passes and what fails</h2>
      <p>Your code should check every output in two steps: (1) does it <strong>parse</strong> as JSON, and (2) does it match the <strong>schema</strong>? The lab shows real kinds of failures for our ticket schema. Pick an example, or type your own JSON.</p>
      <details class="lab">
        <summary>Interactive lab — output checker</summary>
      <div class="demo" id="oc-demo">
        <div class="demo-row">
          <label for="oc-pick">Example:</label>
          <select id="oc-pick"></select>
        </div>
        <label for="oc-text">Model output</label>
        <textarea id="oc-text" spellcheck="false"></textarea>
        <ul class="check-list" id="oc-result" aria-live="polite"></ul>
        <p class="stat" id="oc-note"></p>
      </div>
      </details>
      <h3>Which level should you use?</h3>
      <ul>
        <li>Use <strong>JSON schema</strong> whenever your provider supports it. It removes a whole class of bugs.</li>
        <li>Use <strong>JSON mode</strong> when schema output is not available, and always validate the result in code.</li>
        <li>Use <strong>prompt only</strong> for quick experiments, or with old models and APIs that support nothing else. Expect to clean up fences and extra text.</li>
      </ul>
      </section>
      <section class="chapter" id="section-6">
      <h2>6. Exercise</h2>
      <p>Do this on your own machine with the helper above.</p>
      <ol>
        <li>Write 10 short customer messages. Make some of them tricky: no order number, two problems in one message, a message in Vietnamese, a very polite angry message.</li>
        <li>Label each one by hand with the right category, priority and order_id.</li>
        <li>Run all 10 with each level: prompt only, JSON mode and JSON schema.</li>
        <li>For each level, count: outputs that fail to parse, outputs that fail the schema, and outputs with a wrong value.</li>
        <li>Put the counts in one table. Which errors did the schema remove, and which errors are still there?</li>
      </ol>
      <p>Bonus: run the same test with a very small model (for example <code>qwen2.5:0.5b</code>). Small models make many more format mistakes, so the difference between the levels becomes much bigger.</p>
      </section>
      <section class="chapter" id="section-7">
      <h2>Key takeaways</h2>
      <ul>
        <li>Software needs <strong>data with fixed fields</strong>, not friendly prose.</li>
        <li>Prompt-only JSON guarantees nothing; <strong>JSON mode</strong> guarantees valid JSON; <strong>JSON schema</strong> (strict) guarantees your shape.</li>
        <li>A JSON Schema uses <code>type</code>, <code>properties</code>, <code>required</code>, <code>enum</code> and <code>additionalProperties</code>. Use <code>null</code> for "not found" and an <code>"other"</code> value for "none of these".</li>
        <li>The format can be guaranteed, the <strong>values cannot</strong>. Always test on labeled examples.</li>
      </ul>
      </section>
<script>
// ---- Output checker: JSON.parse, then a tiny JSON Schema check ----
const ocSchema = {
  type: "object",
  properties: {
    category: { type: "string", enum: ["refund", "delivery", "technical", "other"] },
    priority: { type: "string", enum: ["low", "normal", "high"] },
    order_id: { type: ["string", "null"] },
  },
  required: ["category", "priority", "order_id"],
  additionalProperties: false,
};
const ocExamples = [
  ["Prompt only: friendly text and a code fence", 'Sure! Here is the JSON:\n```json\n{"category": "refund", "priority": "high", "order_id": "A1234"}\n```', "The JSON inside is fine, but the extra words and the fence break json.loads()."],
  ["Prompt only: trailing comma", '{"category": "refund", "priority": "high", "order_id": "A1234",}', "JavaScript allows a trailing comma, JSON does not. A very common small-model mistake."],
  ["JSON mode: own key names", '{"category": "Refund", "urgency": "high", "order": "A1234"}', "Valid JSON, but the model chose its own keys and a capital letter. JSON mode does not know your schema."],
  ["JSON mode: wrong type", '{"category": "refund", "priority": 3, "order_id": "A1234"}', "The model used a number for priority. Parsing works; the schema check catches it."],
  ["JSON schema: correct", '{"category": "refund", "priority": "high", "order_id": "A1234"}', "Passes both checks, and the values are right."],
  ["JSON schema: valid but wrong", '{"category": "delivery", "priority": "normal", "order_id": null}', "Passes both checks, but the message asked for a refund and had an order number. A schema cannot catch wrong values."],
];
function typeOf(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (typeof v === "number") return Number.isInteger(v) ? "integer" : "number";
  return typeof v;
}
function checkSchema(schema, value, path, errors) {
  const name = path || "(root)";
  const types = [].concat(schema.type);
  const t = typeOf(value);
  if (!types.some((x) => x === t || (x === "number" && t === "integer"))) {
    errors.push(`${name}: expected ${types.join(" or ")}, got ${t} ${JSON.stringify(value)}`);
    return;
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${name}: ${JSON.stringify(value)} is not one of ${schema.enum.map((x) => JSON.stringify(x)).join(", ")}`);
  }
  if (t === "object") {
    const at = (k) => (path ? `${path}.${k}` : k);
    for (const k of schema.required || []) if (!(k in value)) errors.push(`${at(k)}: required field is missing`);
    for (const k of Object.keys(value)) {
      if (schema.properties && schema.properties[k]) checkSchema(schema.properties[k], value[k], at(k), errors);
      else if (schema.additionalProperties === false) errors.push(`${at(k)}: extra field is not allowed`);
    }
  }
}
const ocPick = document.getElementById("oc-pick");
const ocText = document.getElementById("oc-text");
const ocResult = document.getElementById("oc-result");
const ocNote = document.getElementById("oc-note");
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
ocPick.innerHTML = ocExamples.map(([label], i) => `<option value="${i}">${esc(label)}</option>`).join("") + '<option value="custom">My own text</option>';
function runChecker() {
  const items = [];
  let data;
  try {
    data = JSON.parse(ocText.value);
    items.push('<li class="ok">✓ Step 1 — parses as JSON</li>');
  } catch (e) {
    items.push(`<li class="bad">✗ Step 1 — not valid JSON: ${esc(e.message)}</li>`);
    items.push('<li class="stat">Step 2 skipped: nothing to check.</li>');
  }
  if (data !== undefined) {
    const errors = [];
    checkSchema(ocSchema, data, "", errors);
    if (errors.length === 0) items.push('<li class="ok">✓ Step 2 — matches the ticket schema</li>');
    else items.push(`<li class="bad">✗ Step 2 — ${errors.length} schema error(s):<br>${errors.map((e) => "&nbsp;&nbsp;• " + esc(e)).join("<br>")}</li>`);
  }
  ocResult.innerHTML = items.join("");
}
ocPick.addEventListener("change", () => {
  const ex = ocExamples[Number(ocPick.value)];
  if (ex) { ocText.value = ex[1]; ocNote.textContent = ex[2]; }
  else ocNote.textContent = "Type any JSON. It is checked as you type.";
  runChecker();
});
ocText.addEventListener("input", () => {
  if (ocPick.value !== "custom") { ocPick.value = "custom"; ocNote.textContent = "Type any JSON. It is checked as you type."; }
  runChecker();
});
ocText.value = ocExamples[0][1];
ocNote.textContent = ocExamples[0][2];
runChecker();
</script>
