---
title: "Checking Output with Pydantic, and Retrying When It Fails"
description: "Describe the data you want as a Pydantic class, validate every model output, check business rules, and send errors back to the model in a small retry loop."
date: 2026-12-11
topic: "LLM in Practice"
num: 7
tags:
  - "LLM in Practice"
readingTime: 18
intro: "Even with JSON schema output, things go wrong: a provider that ignores part of the schema, an answer cut off by max_tokens, or numbers that do not add up. In this lesson you describe your data once as a <strong>Pydantic</strong> class, use it to validate every output, and write a short <strong>retry loop</strong> that shows the model its mistake and asks again."
objectives:
  - "Define a Pydantic model with types, Literal, Optional and Field rules."
  - "Validate model output and read Pydantic error messages."
  - "Write a retry loop that sends validation errors back to the model."
  - "Know when a retry will not help, and what libraries like instructor do for you."
quiz:
  - question: "You already use strict JSON schema output. Why validate with Pydantic as well?"
    options:
      - "You do not need to; strict mode checks everything"
      - "Pydantic can check rules a schema cannot, like a total that must equal the sum of the items"
      - "Pydantic makes the model faster"
      - "Pydantic translates the output"
    answer: 1
    explanation: "A JSON schema checks shape and simple types. Business rules across fields, dates in the future, and providers that do not fully support your schema still need a check in code."
  - question: "The response has finish_reason \"length\" and the JSON is cut in the middle. What should you do?"
    options:
      - "Retry with the same settings"
      - "Raise max_tokens or ask for a shorter output; a plain retry will be cut off again"
      - "Lower the temperature"
      - "Add more few-shot examples"
    answer: 1
    explanation: "The model was stopped by the token limit, not by a mistake. The same request will usually stop at the same place."
  - question: "What should the retry message to the model contain?"
    options:
      - "Only the words \"try again\""
      - "The validation error text and a request to return corrected JSON only"
      - "The whole Pydantic source code"
      - "A higher temperature setting"
    answer: 1
    explanation: "The error says exactly which field is wrong and why. The model can fix it much more easily when it sees the error and its previous answer."
  - question: "What is a model_validator in Pydantic good for?"
    options:
      - "Checking one field's type"
      - "Checking rules that involve several fields, like total = sum of item prices"
      - "Choosing which LLM to call"
      - "Making fields optional"
    answer: 1
    explanation: "A field_validator checks one field. A model_validator with mode=\"after\" sees the whole object, so it can compare fields."
  - question: "The model wraps its JSON in ```json fences. Why fix this in code instead of retrying?"
    options:
      - "Retrying is not allowed"
      - "A retry costs another full model call (time and money) for something code can fix for free"
      - "Fences are valid JSON"
      - "Pydantic cannot read text"
    answer: 1
    explanation: "Clean cheap, predictable problems in code. Spend retries only on errors that need the model to think again."
references:
  - "Pydantic. <a href=\"https://docs.pydantic.dev/latest/concepts/models/\">Models</a> and <a href=\"https://docs.pydantic.dev/latest/concepts/validators/\">Validators</a>."
  - "Pydantic. <a href=\"https://docs.pydantic.dev/latest/concepts/json_schema/\">JSON Schema</a>. How model_json_schema() builds a schema from a class."
  - "Instructor. <a href=\"https://python.useinstructor.com/\">Instructor documentation</a>. Structured outputs with Pydantic and automatic retries."
  - "OpenAI. <a href=\"https://platform.openai.com/docs/guides/structured-outputs\">Structured Outputs guide</a>. Supported schema features and refusals."
---

      <section class="chapter" id="section-1">
      <h2>1. Why check the output at all?</h2>
      <p>In the last lesson (LLM in Practice - 6) a JSON schema fixed the <em>shape</em> of the output. That is a big step, but four kinds of problems are still left:</p>
      <ul>
        <li><strong>The provider is not strict.</strong> JSON mode, older APIs, some local servers and some schema keywords give no full guarantee.</li>
        <li><strong>The output is cut off.</strong> If <code>max_tokens</code> is reached, you get half a JSON object (LLM Basics - 7).</li>
        <li><strong>The values break your rules.</strong> A quantity of −2, an invoice date next year, or a total that is not the sum of the items. A schema cannot see this.</li>
        <li><strong>The model refuses.</strong> Some APIs return a refusal message instead of the object.</li>
      </ul>
      <p>So the rule is simple: <strong>never trust the output; validate it</strong>, the same way you would validate data from a web form. In Python the standard tool for this is <strong>Pydantic</strong>.</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Pydantic in a nutshell</h2>
      <p class="note"><strong>Libraries in this lesson:</strong> <code>pydantic</code> v2 (<code>pip install pydantic</code>): <code>BaseModel</code>, <code>Field</code>, <code>ValidationError</code>, <code>model_validate_json()</code>, <code>model_json_schema()</code>, <code>field_validator</code> and <code>model_validator</code>. At the end: <code>instructor</code> (optional).</p>
      <p>You describe your data as a Python class with type hints. Pydantic then checks any input against it and gives clear error messages.</p>
<pre class="output"><code>from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, ValidationError
<span></span>
class Ticket(BaseModel):
    model_config = ConfigDict(extra="forbid")   # no unknown fields
<span></span>
    category: Literal["refund", "delivery", "technical", "other"]
    priority: Literal["low", "normal", "high"]
    order_id: Optional[str] = Field(
        description="Order number like A1234, or null if there is none")
<span></span>
raw = '{"category": "refund", "priority": "urgent", "order_id": "A1234"}'
try:
    ticket = Ticket.model_validate_json(raw)   # parse + validate in one step
except ValidationError as e:
    print(e)</code></pre>
<pre class="output"><code>1 validation error for Ticket
priority
  Input should be 'low', 'normal' or 'high' [type=literal_error, input_value='urgent', input_type=str]</code></pre>
      <p>Good things to notice:</p>
      <ul>
        <li><code>Literal[...]</code> becomes an <code>enum</code>, and <code>Optional[str]</code> with no default means "required, but may be null". This is exactly the strict-mode style from the last lesson.</li>
        <li><code>model_validate_json()</code> also fails with a <code>ValidationError</code> when the text is not JSON at all, so one <code>except</code> catches both problems.</li>
        <li>The error message names the field, the rule and the bad value. That makes it a perfect message to send back to the model.</li>
      </ul>
      <h3>One class, two jobs</h3>
      <p>The same class can produce the JSON schema for the API, so you never write the schema by hand again:</p>
<pre class="output"><code>def schema_format(model_cls):
    """Turn a Pydantic class into an OpenAI-style response_format."""
    return {
        "type": "json_schema",
        "json_schema": {
            "name": model_cls.__name__,
            "schema": model_cls.model_json_schema(),
            "strict": True,
        },
    }</code></pre>
      <p>With the official OpenAI SDK you can also pass the class directly: <code>client.chat.completions.parse(..., response_format=Ticket)</code> (called <code>client.beta.chat.completions.parse</code> in older versions). The helper above works with any OpenAI-compatible server, including Ollama and vLLM.</p>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Rules beyond types</h2>
      <p>Types are only the first layer. Real data has <strong>business rules</strong>. Pydantic lets you add them next to the fields:</p>
<pre class="output"><code>from datetime import date
from pydantic import field_validator, model_validator
<span></span>
class LineItem(BaseModel):
    name: str
    quantity: int = Field(gt=0)          # must be greater than 0
    unit_price: float = Field(ge=0)      # must be 0 or more
<span></span>
class Invoice(BaseModel):
    invoice_no: str
    issue_date: date                     # "2026-11-30" becomes a date object
    currency: Literal["VND", "USD", "EUR"]
    items: list[LineItem]
    total: float = Field(ge=0)
<span></span>
    @field_validator("issue_date")
    @classmethod
    def not_in_future(cls, v: date) -&gt; date:
        if v &gt; date.today():
            raise ValueError("issue_date is in the future")
        return v
<span></span>
    @model_validator(mode="after")
    def total_matches_items(self):
        expected = sum(i.quantity * i.unit_price for i in self.items)
        if abs(expected - self.total) &gt; 0.01:
            raise ValueError(f"total is {self.total} but the items add up to {expected}")
        return self</code></pre>
      <ul>
        <li><strong>Field rules</strong> (<code>gt</code>, <code>ge</code>, <code>max_length</code>, …) check one value.</li>
        <li><strong><code>field_validator</code></strong> runs your own code on one field.</li>
        <li><strong><code>model_validator(mode="after")</code></strong> sees the whole object, so it can compare fields, like the total against the items.</li>
      </ul>
      <p>Be careful with strict rules. If a receipt really has a service fee, the "total = sum of items" rule is wrong, and a retry will <em>push the model to change a correct number</em>. Only add rules that are always true for your data.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. The retry loop</h2>
      <p>When validation fails, the cheapest fix is often to show the model its answer and the error, and ask again. The model reads the error like a person would and corrects the field.</p>
<pre class="output"><code>from pydantic import BaseModel, ValidationError
<span></span>
def clean(raw: str) -&gt; str:
    """Fix cheap problems in code instead of paying for a retry."""
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.strip("`").removeprefix("json").strip()
    return raw
<span></span>
def ask_structured(model_cls: type[BaseModel], messages: list, max_retries: int = 2):
    messages = list(messages)                    # do not change the caller's list
    for attempt in range(max_retries + 1):
        resp = client.chat.completions.create(
            model=MODEL, messages=messages, temperature=0,
            response_format=schema_format(model_cls),
        )
        choice = resp.choices[0]
        raw = choice.message.content or ""
        if choice.finish_reason == "length":
            raise RuntimeError("Output was cut off: raise max_tokens instead of retrying")
        try:
            return model_cls.model_validate_json(clean(raw))
        except ValidationError as e:
            error_text = str(e)
            print(f"attempt {attempt + 1} failed:\n{error_text}")
        messages += [
            {"role": "assistant", "content": raw},
            {"role": "user", "content":
                f"Your JSON has errors:\n{error_text}\n"
                "Fix them and return the corrected JSON only."},
        ]
    raise ValueError(f"No valid output after {max_retries + 1} attempts:\n{error_text}")
<span></span>
text = "Receipt INV-07, 30/11/2026. 2 x Coffee 45.000đ, 1 x Cake 30.000đ. Total: 120.000đ"
invoice = ask_structured(Invoice, [
    {"role": "system", "content": "Extract the invoice. Dates as YYYY-MM-DD, money as numbers."},
    {"role": "user", "content": text},
])
print(invoice.total)   # 120000.0</code></pre>
      <p>The lab plays this loop step by step with example outputs. Change the number of retries to see the loop give up.</p>
      <details class="lab">
        <summary>Interactive lab — the retry loop, step by step</summary>
      <div class="demo" id="rt-demo">
        <div class="demo-row">
          <label for="rt-max">max_retries:</label>
          <select id="rt-max"><option value="0">0</option><option value="1">1</option><option value="2" selected>2</option></select>
          <button class="btn" type="button" id="rt-next">Next step</button>
          <button class="btn secondary" type="button" id="rt-reset">Reset</button>
        </div>
        <ol class="think-steps" id="rt-log" aria-live="polite"></ol>
        <p class="demo-head">Messages sent on the next call</p>
        <div class="output" id="rt-msgs"></div>
        <p class="stat" id="rt-cost"></p>
      </div>
      </details>
      <h3>Good habits for retries</h3>
      <ul>
        <li><strong>Keep the limit small</strong> (1–2). If the model fails three times, the problem is usually your prompt, schema or model choice.</li>
        <li><strong>Every retry costs a full call</strong>, and the input grows each time. Watch the token count in the lab.</li>
        <li><strong>Log every failure</strong> with the input. Failures are the best test cases for improving your prompt.</li>
        <li><strong>Do not retry</strong> on <code>finish_reason == "length"</code>, on refusals, or on network errors (those need a normal retry with backoff, not an error message).</li>
      </ul>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Libraries that do this for you</h2>
      <p>Once you understand the loop, you can use a library that packs it into one call. The most popular one is <strong>instructor</strong>:</p>
<pre class="output"><code># pip install instructor
import instructor
<span></span>
iclient = instructor.from_openai(client, mode=instructor.Mode.JSON)  # same client as before
invoice = iclient.chat.completions.create(
    model=MODEL,
    messages=[{"role": "user", "content": text}],
    response_model=Invoice,      # your Pydantic class
    max_retries=2,               # the retry loop from section 4
)
print(invoice.items[0].name)     # a real Invoice object, already validated</code></pre>
      <p>It does the same steps you wrote: build the schema, call the model, validate, and send errors back. Other options are PydanticAI and the <code>parse()</code> helper in the OpenAI SDK. Start with your own 30-line loop: when something goes wrong, you will know exactly where to look.</p>
      </section>
      <section class="chapter" id="section-6">
      <h2>6. Exercise</h2>
      <ol>
        <li>Write the <code>Invoice</code> classes and <code>ask_structured()</code> on your machine.</li>
        <li>Make 20 receipt texts: some clean, some messy (Vietnamese number format like <code>45.000đ</code>, missing dates, a discount line, a service fee).</li>
        <li>Run all 20 and log for each one: number of attempts, final result or error, and total tokens used (from <code>resp.usage</code>).</li>
        <li>Find the receipts where the <code>total_matches_items</code> rule was wrong (for example, a service fee). Change the schema so this case is handled honestly, for example with a <code>fees</code> field.</li>
        <li>Rewrite the same thing with <code>instructor</code> and check that you get the same results.</li>
      </ol>
      </section>
      <section class="chapter" id="section-7">
      <h2>Key takeaways</h2>
      <ul>
        <li><strong>Validate every output</strong>, even with strict schemas: cut-offs, weak providers and broken business rules still happen.</li>
        <li>A <strong>Pydantic class</strong> is one source of truth: it validates the output and generates the JSON schema for the API.</li>
        <li>Use field rules, <code>field_validator</code> and <code>model_validator</code> for rules a schema cannot express, but only for rules that are always true.</li>
        <li>A small <strong>retry loop</strong> that sends the error back fixes most mistakes. Fix cheap problems in code, and do not retry on cut-offs.</li>
      </ul>
      </section>
<script>
// ---- Retry loop stepper (pre-written example outputs) ----
const rtInput = "Receipt INV-07, 30/11/2026. 2 x Coffee 45.000đ, 1 x Cake 30.000đ. Total: 120.000đ";
const rtItems = '"items": [{"name": "Coffee", "quantity": 2, "unit_price": 45000}, {"name": "Cake", "quantity": 1, "unit_price": 30000}]';
const rtAttempts = [
  {
    raw: '```json\n{"invoice_no": "INV-07", "issue_date": "2026-11-30", "currency": "VND", ' + rtItems + ', "total": "120.000 VND"}\n```',
    note: "clean() removes the ```json fence for free. Then Pydantic checks the fields.",
    error: "1 validation error for Invoice\ntotal\n  Input should be a valid number, unable to parse string as a number [type=float_parsing, input_value='120.000 VND', input_type=str]",
    tokens: 60,
  },
  {
    raw: '{"invoice_no": "INV-07", "issue_date": "2026-11-30", "currency": "VND", ' + rtItems + ', "total": 12000}',
    note: "The type is fixed, but the model dropped a zero. Types pass; the model_validator runs.",
    error: "1 validation error for Invoice\n  Value error, total is 12000.0 but the items add up to 120000.0 [type=value_error]",
    tokens: 55,
  },
  {
    raw: '{"invoice_no": "INV-07", "issue_date": "2026-11-30", "currency": "VND", ' + rtItems + ', "total": 120000}',
    note: "All fields and rules pass.",
    error: null,
    tokens: 55,
  },
];
const RT_BASE_TOKENS = 70; // system prompt + receipt text (rough example)
const RT_ERROR_TOKENS = 45; // one error message (rough example)
const rtLog = document.getElementById("rt-log");
const rtMsgs = document.getElementById("rt-msgs");
const rtCost = document.getElementById("rt-cost");
const rtNext = document.getElementById("rt-next");
const rtMax = document.getElementById("rt-max");
const rtEsc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
let rtEvents = [], rtStep = 0, rtMessages = [], rtSent = 0;
function rtBuild() {
  const max = Number(rtMax.value);
  rtEvents = [];
  for (let i = 0; i < rtAttempts.length; i++) {
    const a = rtAttempts[i];
    rtEvents.push({ kind: "call", i });
    rtEvents.push({ kind: "check", i });
    if (!a.error) { rtEvents.push({ kind: "done", i }); break; }
    if (i < max) rtEvents.push({ kind: "append", i });
    else { rtEvents.push({ kind: "fail", i }); break; }
  }
}
function rtTokens() {
  return RT_BASE_TOKENS + rtMessages.slice(2).reduce((s, m) => s + m.tokens, 0);
}
function rtRenderMsgs() {
  rtMsgs.innerHTML = rtMessages.map((m) => `<strong>${m.role}:</strong> ${rtEsc(m.content)}`).join("\n\n");
  rtCost.textContent = `Input tokens on the next call: about ${rtTokens()} · tokens sent so far: about ${rtSent}`;
}
function rtReset() {
  rtBuild();
  rtStep = 0;
  rtSent = 0;
  rtMessages = [
    { role: "system", content: "Extract the invoice. Dates as YYYY-MM-DD, money as numbers.", tokens: 0 },
    { role: "user", content: rtInput, tokens: 0 },
  ];
  rtLog.innerHTML = "";
  rtNext.disabled = false;
  rtRenderMsgs();
}
function rtAdd(html, cls = "") {
  const li = document.createElement("li");
  if (cls) li.className = cls;
  li.innerHTML = html;
  rtLog.append(li);
}
rtNext.addEventListener("click", () => {
  const ev = rtEvents[rtStep++];
  if (!ev) return;
  const a = rtAttempts[ev.i];
  if (ev.kind === "call") {
    rtSent += rtTokens();
    rtAdd(`<strong>Attempt ${ev.i + 1}:</strong> call the model. It returns:<br><code>${rtEsc(a.raw)}</code>`);
  } else if (ev.kind === "check") {
    if (a.error) rtAdd(`${rtEsc(a.note)}<br><span class="bad">✗ ValidationError:</span><br><code>${rtEsc(a.error).replace(/\n/g, "<br>")}</code>`);
    else rtAdd(`${rtEsc(a.note)} <span class="ok">✓ valid</span>`);
  } else if (ev.kind === "append") {
    rtMessages.push({ role: "assistant", content: a.raw, tokens: a.tokens });
    rtMessages.push({ role: "user", content: `Your JSON has errors:\n${a.error}\nFix them and return the corrected JSON only.`, tokens: RT_ERROR_TOKENS });
    rtAdd("Add the bad answer and the error to the messages, then try again.");
  } else if (ev.kind === "done") {
    rtAdd(`Return the Invoice object after ${ev.i + 1} call(s). total = 120000.0`, "final");
  } else if (ev.kind === "fail") {
    rtAdd(`max_retries reached: raise ValueError after ${ev.i + 1} call(s). Log the input as a test case.`, "final");
  }
  rtRenderMsgs();
  if (rtStep >= rtEvents.length) rtNext.disabled = true;
});
document.getElementById("rt-reset").addEventListener("click", rtReset);
rtMax.addEventListener("change", rtReset);
rtReset();
</script>
