---
title: "Designing a Schema the Model Can Fill In Correctly"
description: "The schema is part of the prompt: clear names, descriptions, enums with a way out, null for missing values, reasoning before decisions, and math done in code."
date: 2026-12-11
topic: "LLM in Practice"
num: 10
tags:
  - "LLM in Practice"
readingTime: 16
intro: "Two schemas can ask for the same data and get very different accuracy. The model reads your field names, descriptions and enum values, and it fills the fields from top to bottom. So a <strong>schema is also a prompt</strong>. In this lesson you learn practical rules for schemas that models fill in correctly, and you check schemas with a small linter."
objectives:
  - "Explain why field names, descriptions and order work as part of the prompt."
  - "Apply rules for names, descriptions, enums, null values and field order."
  - "Move math, IDs and conversions from the model to your code."
  - "Check a schema against provider limits and version it like code."
quiz:
  - question: "Why does a field's description matter for accuracy?"
    options:
      - "It does not; only types matter"
      - "The model reads it, so it works like an instruction for that field"
      - "It makes the JSON smaller"
      - "Only people read descriptions"
    answer: 1
    explanation: "The schema is sent to the model. A description like \"high = the customer cannot use the product\" tells it how to decide."
  - question: "Why should a reasoning field come before the category field?"
    options:
      - "Alphabetical order"
      - "The model writes fields from top to bottom, so it can use the reasoning when it chooses the category"
      - "JSON requires it"
      - "It makes parsing faster"
    answer: 1
    explanation: "Generation is left to right. Reasoning written after the decision cannot change the decision."
  - question: "Your schema asks the model for total_refund. What is better?"
    options:
      - "Ask for the items with quantity and price, and compute the total in code"
      - "Ask for the total twice and compare"
      - "Use a higher temperature"
      - "Remove the total from the data"
    answer: 0
    explanation: "Models make arithmetic slips. Code does not. Ask the model for raw facts and derive numbers yourself."
  - question: "Your category enum is refund, delivery, technical. A customer asks about changing their password. What happens?"
    options:
      - "The model returns an error"
      - "The model is forced to pick a wrong category; add an \"other\" (or \"account\") value"
      - "The model leaves the field empty"
      - "Nothing; enums are only hints"
    answer: 1
    explanation: "With strict output, the model must choose one of the values. Give it an honest way out."
  - question: "In OpenAI strict mode, how do you make a field optional?"
    options:
      - "Leave it out of required"
      - "Keep it in required, and allow null in its type, for example [\"string\", \"null\"]"
      - "Give it a default value"
      - "Add optional: true"
    answer: 1
    explanation: "Strict mode needs every field in required. \"Optional\" is expressed as \"may be null\"."
references:
  - "OpenAI. <a href=\"https://platform.openai.com/docs/guides/structured-outputs\">Structured Outputs guide</a>. See the sections on supported schemas and key ordering."
  - "Pydantic. <a href=\"https://docs.pydantic.dev/latest/concepts/json_schema/\">JSON Schema</a> and <a href=\"https://docs.pydantic.dev/latest/concepts/fields/\">Fields</a>."
  - "JSON Schema. <a href=\"https://json-schema.org/understanding-json-schema\">Understanding JSON Schema</a>."
---

      <section class="chapter" id="section-1">
      <h2>1. The schema is part of the prompt</h2>
      <p>When you send a JSON schema, the provider passes it to the model, and the model reads it. Three parts of the schema change the answer:</p>
      <ul>
        <li><strong>Names and descriptions</strong> tell the model what each field means. <code>prio</code> says almost nothing; <code>priority</code> with "high = the customer cannot use the product" says a lot.</li>
        <li><strong>Allowed values</strong> (enums, null) decide what the model is <em>able</em> to say. If the honest answer is not allowed, you get a dishonest one.</li>
        <li><strong>Field order</strong> decides what the model has already "thought" when it fills a field, because it writes from top to bottom (LLM Basics - 2).</li>
      </ul>
      <p>CV comparison: it is like designing the label set for a detection dataset. Unclear class definitions, missing "background" or "other" classes, and overlapping labels hurt every model trained on them, however good the model is.</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Ten rules for good schemas</h2>
      <ol>
        <li><strong>Clear, full names.</strong> <code>order_id</code>, not <code>oid</code>. Put units in names: <code>weight_kg</code>, <code>price_vnd</code>.</li>
        <li><strong>A description for every field</strong>: meaning, format, an example, and what to do when the value is missing.</li>
        <li><strong>Enums for closed sets</strong>, with labels instead of numbers: <code>"low" | "normal" | "high"</code>, not 1–5 with no meaning.</li>
        <li><strong>An escape value</strong> in category lists: <code>"other"</code> or <code>"unknown"</code>.</li>
        <li><strong>Null for "not found".</strong> Never force a value the text may not have.</li>
        <li><strong>Reasoning before decisions.</strong> A short <code>reasoning</code> or <code>evidence</code> field before <code>category</code> often improves accuracy (and helps you debug).</li>
        <li><strong>Let code do the math.</strong> Ask for raw facts (items, prices, dates); compute totals, ages and conversions in code. Never ask the model to invent IDs.</li>
        <li><strong>Small and flat.</strong> Two or three levels of nesting at most. If you need more than about 20 fields, split the work into several calls.</li>
        <li><strong>Describe list items</strong>, say "empty list if none", and set a maximum length.</li>
        <li><strong>Version the schema</strong> like code, and test each change on your gold set (LLM in Practice - 9).</li>
      </ol>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Before and after</h2>
      <p class="note"><strong>Libraries in this lesson:</strong> <code>pydantic</code> (<code>Field</code>, <code>Literal</code>, <code>Optional</code>, <code>ConfigDict</code>, <code>model_json_schema()</code>) and the <code>ask_structured()</code> helper from LLM in Practice - 7.</p>
      <p>A support-ticket schema written in a hurry:</p>
<pre class="output"><code>class TicketV1(BaseModel):
    cat: str               # which values? "Refund", "refunds", "money back"?
    prio: int              # is 1 high or low?
    oid: str               # what if the message has no order number?
    answer: str            # the decision comes first...
    reason: str            # ...and the reasoning after it
    total_refund: float    # the model must do arithmetic
    customer: dict         # anything at all can go here</code></pre>
      <p>The same data, designed with the rules:</p>
<pre class="output"><code>from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field
<span></span>
class RefundItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(description="Product name as written")
    quantity: int = Field(gt=0, description="How many, as written")
    unit_price: Optional[float] = Field(description="Price per item as written, or null if missing")
<span></span>
class TicketV2(BaseModel):
    model_config = ConfigDict(extra="forbid")
<span></span>
    reasoning: str = Field(description="One or two sentences: what the customer wants and why")
    category: Literal["refund", "delivery", "technical", "account", "other"] = Field(
        description="Main topic of the message. Use 'other' if none fits.")
    priority: Literal["low", "normal", "high"] = Field(
        description="high = the customer cannot use the product or mentions legal action; "
                    "low = a question with no problem")
    order_id: Optional[str] = Field(
        description="Order number like A1234, exactly as written, or null if missing")
    refund_items: list[RefundItem] = Field(
        max_length=20, description="Items the customer wants money back for; empty list if none")
<span></span>
ticket = ask_structured(TicketV2, messages)
<span></span>
# Math in code, not in the model:
total_refund = sum(i.quantity * (i.unit_price or 0) for i in ticket.refund_items)</code></pre>
      <p>What changed: every field has a meaning; the model can say "other" and "null"; it explains before it decides; arithmetic moved to Python; and <code>customer: dict</code> is gone because nobody had decided what it should hold. If you need customer data, design a <code>Customer</code> class with named fields.</p>
      <p>To see exactly what the model receives, print the schema: <code>print(json.dumps(TicketV2.model_json_schema(), indent=2))</code>.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Provider limits and versioning</h2>
      <ul>
        <li><strong>Strict mode rules (OpenAI):</strong> every field must be in <code>required</code>, and every object needs <code>additionalProperties: false</code> (<code>extra="forbid"</code> in Pydantic). "Optional" means "may be null".</li>
        <li><strong>Supported keywords differ.</strong> Some providers ignore or reject <code>pattern</code>, <code>format</code>, <code>minimum</code> or <code>maxItems</code>, and there are limits on nesting depth and the number of fields. Pydantic still checks every rule in your code, so a rule the provider ignores is not lost; it may just cost a retry.</li>
        <li><strong>Key order is kept.</strong> Providers generate fields in the order of your schema, which is why rule 6 works.</li>
        <li><strong>Version it.</strong> Keep <code>TicketV1</code>, <code>TicketV2</code> in your code, store the schema version with every record, and compare versions on the gold set before switching. A field renamed in the schema is a breaking change for everything that reads your database.</li>
      </ul>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Check a schema</h2>
      <p>The lab runs simple checks for the rules above on a JSON Schema. Load the "before" and "after" versions of the ticket schema, or paste a schema of your own (for example from <code>model_json_schema()</code>; the checker reads inline objects, not <code>$ref</code>).</p>
      <details class="lab">
        <summary>Interactive lab — schema checker</summary>
      <div class="demo" id="sl-demo">
        <div class="demo-row">
          <button class="btn secondary" type="button" data-preset="bad">Load "before" schema</button>
          <button class="btn secondary" type="button" data-preset="good">Load "after" schema</button>
        </div>
        <label for="sl-text">JSON Schema</label>
        <textarea id="sl-text" spellcheck="false" style="min-height:16em"></textarea>
        <p class="result" id="sl-score" aria-live="polite"></p>
        <ul class="check-list" id="sl-list"></ul>
      </div>
      </details>
      <p>These checks are only a guide. A schema can pass all of them and still be wrong for your task. The real test is accuracy on your gold set.</p>
      </section>
      <section class="chapter" id="section-6">
      <h2>6. Exercise</h2>
      <ol>
        <li>Take the <code>JobPost</code> schema from LLM in Practice - 9. Write a quick "v1" with short names, no descriptions and no null, and a careful "v2" that follows the ten rules.</li>
        <li>Paste both <code>model_json_schema()</code> outputs into the checker above.</li>
        <li>Run both versions on your 20 gold documents with the same prompt and model. Compare field accuracy and the invented count.</li>
        <li>Change one thing at a time in v2: remove the descriptions, then move <code>salary_evidence</code> after the salary fields. Which change hurts most?</li>
        <li>Repeat with a small model (for example <code>qwen2.5:1.5b</code>). Schema quality usually matters more for small models.</li>
      </ol>
      </section>
      <section class="chapter" id="section-7">
      <h2>Key takeaways</h2>
      <ul>
        <li>The model reads your schema, so <strong>names, descriptions, allowed values and order</strong> are part of the prompt.</li>
        <li>Use enums with labels and an <strong>"other"</strong> value, <strong>null</strong> for missing data, and put <strong>reasoning before decisions</strong>.</li>
        <li>Keep schemas <strong>small and flat</strong>; let <strong>code</strong> do math, IDs and conversions.</li>
        <li>Respect provider limits, <strong>version</strong> your schema, and judge every change on the gold set.</li>
      </ul>
      </section>
<script>
// ---- Schema checker: simple heuristics for the ten rules ----
const slPresets = {
  bad: {
    type: "object",
    properties: {
      cat: { type: "string" },
      prio: { type: "integer" },
      oid: { type: "string" },
      answer: { type: "string", description: "Reply to send to the customer" },
      reason: { type: "string" },
      total_refund: { type: "number" },
      customer: { type: "object" },
    },
    required: ["cat", "prio", "answer"],
  },
  good: {
    type: "object",
    properties: {
      reasoning: { type: "string", description: "One or two sentences: what the customer wants and why" },
      category: { type: "string", enum: ["refund", "delivery", "technical", "account", "other"], description: "Main topic of the message. Use 'other' if none fits." },
      priority: { type: "string", enum: ["low", "normal", "high"], description: "high = the customer cannot use the product or mentions legal action; low = a question with no problem" },
      order_id: { type: ["string", "null"], description: "Order number like A1234, exactly as written, or null if missing" },
      refund_items: {
        type: "array", maxItems: 20, description: "Items the customer wants money back for; empty list if none",
        items: {
          type: "object",
          properties: {
            name: { type: "string", description: "Product name as written" },
            quantity: { type: "integer", description: "How many, as written" },
            unit_price: { type: ["number", "null"], description: "Price per item as written, or null if missing" },
          },
          required: ["name", "quantity", "unit_price"],
          additionalProperties: false,
        },
      },
    },
    required: ["reasoning", "category", "priority", "order_id", "refund_items"],
    additionalProperties: false,
  },
};
const SL_SHORT_OK = new Set(["name", "city", "date", "type", "unit", "note", "code", "url", "id", "tags", "year", "text", "kind", "role", "size"]);
const slTypes = (p) => [].concat(p.type || []);
const slEsc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
function slCheck(root) {
  const props = [];   // {name, path, schema, parent}
  const objects = []; // {path, schema, depth}
  (function walk(node, path, depth) {
    const t = slTypes(node);
    if (t.includes("object")) {
      objects.push({ path: path || "(root)", schema: node, depth });
      for (const [name, p] of Object.entries(node.properties || {})) {
        const full = path ? `${path}.${name}` : name;
        props.push({ name, path: full, schema: p, parent: node });
        walk(p, full, depth + 1);
      }
    }
    if (t.includes("array") && node.items) walk(node.items, `${path}[]`, depth);
  })(root, "", 1);
  const rules = [];
  const add = (title, bad, tip) => rules.push({ title, bad, tip });
  add("Clear, full field names", props.filter((p) => p.name.length <= 4 && !p.name.includes("_") && !SL_SHORT_OK.has(p.name)).map((p) => p.path), "Short names like these are guesses for the model.");
  add("Every field has a description", props.filter((p) => !p.schema.description).map((p) => p.path), "Say what it means, the format, and what to do when it is missing.");
  add("Closed sets use enums with labels", props.filter((p) => /(^|_)(cat|category|type|status|kind|prio|priority|level|score|rating|label)$/.test(p.name) && !p.schema.enum).map((p) => p.path), "Use an enum of words like low/normal/high.");
  add("Category lists (4+ values) have an escape value", props.filter((p) => p.schema.enum && p.schema.enum.length >= 4 && !p.schema.enum.some((v) => /^(other|unknown|none|n\/a)$/i.test(String(v)))).map((p) => p.path), "Add \"other\" or \"unknown\".");
  add("Values that may be missing can be null", props.filter((p) => !slTypes(p.schema).includes("null") && (/id$/.test(p.name) || /\b(optional|or null|if missing|if not given|may be missing)\b/i.test(p.schema.description || ""))).map((p) => p.path), "IDs and optional facts are often not in the text.");
  add("Every field is required (strict mode)", props.filter((p) => !(p.parent.required || []).includes(p.name)).map((p) => p.path), "Keep all fields in required; use null for \"optional\".");
  add("Objects set additionalProperties: false", objects.filter((o) => o.schema.additionalProperties !== false).map((o) => o.path), "Otherwise extra keys are allowed.");
  add("No free-form objects", objects.filter((o) => !o.schema.properties || Object.keys(o.schema.properties).length === 0).map((o) => o.path), "Design named fields instead of a bare object.");
  const orderBad = [];
  for (const o of objects) {
    const names = Object.keys(o.schema.properties || {});
    const r = names.findIndex((n) => /reason|evidence|explanation|thinking/.test(n));
    const d = names.findIndex((n) => /answer|label|category|decision|verdict|priority/.test(n));
    if (r >= 0 && d >= 0 && r > d) orderBad.push(`${o.path}: "${names[r]}" after "${names[d]}"`);
  }
  add("Reasoning comes before decisions", orderBad, "The model writes top to bottom.");
  add("Math is done in code", props.filter((p) => /(^|_)(total|sum|count|average|avg|age)(_|$)/.test(p.name)).map((p) => p.path), "Ask for the raw facts and compute this yourself.");
  add("Lists have a maximum length", props.filter((p) => slTypes(p.schema).includes("array") && p.schema.maxItems === undefined).map((p) => p.path), "Set maxItems (max_length in Pydantic).");
  const deep = Math.max(...objects.map((o) => o.depth));
  add("Small and flat (depth ≤ 3, ≤ 20 fields)", [...(deep > 3 ? [`depth ${deep}`] : []), ...(props.length > 20 ? [`${props.length} fields`] : [])], "Split big schemas into several calls.");
  return rules;
}
const slText = document.getElementById("sl-text");
function slRun() {
  const out = document.getElementById("sl-list");
  const score = document.getElementById("sl-score");
  let schema;
  try { schema = JSON.parse(slText.value); }
  catch (e) { score.innerHTML = `<span class="bad">Not valid JSON: ${slEsc(e.message)}</span>`; out.innerHTML = ""; return; }
  if (!schema || typeof schema !== "object" || !slTypes(schema).includes("object")) {
    score.innerHTML = '<span class="bad">The root must be a schema with "type": "object".</span>'; out.innerHTML = ""; return;
  }
  const rules = slCheck(schema);
  const passed = rules.filter((r) => r.bad.length === 0).length;
  score.textContent = `${passed} / ${rules.length} checks passed`;
  out.innerHTML = rules.map((r) => r.bad.length === 0
    ? `<li class="ok">✓ ${slEsc(r.title)}</li>`
    : `<li class="bad">⚠ ${slEsc(r.title)}: ${slEsc(r.bad.slice(0, 6).join(", ") + (r.bad.length > 6 ? ", …" : ""))}<br><span class="stat">${slEsc(r.tip)}</span></li>`).join("");
}
document.querySelectorAll("#sl-demo [data-preset]").forEach((b) => b.addEventListener("click", () => {
  slText.value = JSON.stringify(slPresets[b.dataset.preset], null, 2);
  slRun();
}));
slText.addEventListener("input", slRun);
slText.value = JSON.stringify(slPresets.bad, null, 2);
slRun();
</script>
