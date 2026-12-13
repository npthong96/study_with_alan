---
title: "Extracting Information from Text"
description: "Turn messy text like job posts and receipts into clean records: the pipeline, prompts that do not invent values, evidence checks, and how to measure accuracy per field."
date: 2026-12-11
topic: "LLM in Practice"
num: 9
tags:
  - "LLM in Practice"
readingTime: 20
intro: "Job posts, receipts, emails and CVs hold useful facts, but as messy text. <strong>Information extraction</strong> turns them into clean records you can search, count and store. With structured output this is one of the most useful things an LLM can do. In this lesson you build a full extraction pipeline and, just as important, learn to <strong>measure</strong> how good it is."
objectives:
  - "Design an extraction pipeline from raw text to validated, normalized records."
  - "Write extraction prompts and schemas that reduce invented values."
  - "Measure quality per field: correct, wrong, missed and invented, plus precision and recall for lists."
  - "Handle long documents, cost and private data."
quiz:
  - question: "The job post has no salary, but the model returns salary_min = 30,000,000. What kind of error is this?"
    options:
      - "Missed"
      - "Invented (a hallucination, like a false positive in detection)"
      - "Correct"
      - "A parsing error"
    answer: 1
    explanation: "The gold answer is empty but the model gave a value. This is the most dangerous error, because the record looks complete and true."
  - question: "Why ask the model to copy the exact source words into an evidence field?"
    options:
      - "It makes the output shorter"
      - "Your code can check that the words really appear in the text; if not, the value may be invented"
      - "It is required by JSON Schema"
      - "It makes the model faster"
    answer: 1
    explanation: "A simple substring check is a cheap and strong guard against made-up values."
  - question: "The gold city is \"Hanoi\" and the model wrote \"Ha Noi\". Why normalize before comparing?"
    options:
      - "To make the model look better than it is"
      - "Because both mean the same thing; without normalization you would count it as wrong and fix the wrong problem"
      - "Because JSON cannot store spaces"
      - "Normalization is never useful"
    answer: 1
    explanation: "Decide on fair matching rules first (case, spaces, accents, aliases). Then the remaining errors are real errors."
  - question: "How should you score a list field like skills?"
    options:
      - "Only exact equality of the whole list"
      - "Match items between gold and prediction, then compute precision, recall and F1"
      - "Count the length of the list"
      - "Use the first item only"
    answer: 1
    explanation: "This is like matching predicted boxes to ground-truth boxes: extra items lower precision, missing items lower recall."
  - question: "A contract is longer than the model's context window. What is a good approach?"
    options:
      - "Cut it and keep only the first part"
      - "Split it into chunks, extract from each, then merge and remove duplicates"
      - "Raise the temperature"
      - "Use JSON mode"
    answer: 1
    explanation: "Chunk with a little overlap, extract per chunk, keep where each value came from, and merge the results in code."
---

      <section class="chapter" id="section-1">
      <h2>1. What is information extraction?</h2>
      <p><strong>Information extraction</strong> means reading unstructured text and filling in a fixed record. Some common examples:</p>
      <ul>
        <li>Job posts → title, city, salary range, skills.</li>
        <li>Receipts and invoices → date, items, total.</li>
        <li>Support emails → product, problem type, order number.</li>
        <li>CVs → education, years of experience, languages.</li>
      </ul>
      <p>Before LLMs, this was done with rules and trained models such as <strong>NER</strong> (named entity recognition). They are fast and cheap, but every new field needs new labeled data. An LLM can extract a new field from a description alone, works across languages and messy formats, and can normalize values ("15–25 triệu" → 15,000,000–25,000,000 VND) in the same step. The price: higher cost per document, and the risk of <strong>invented values</strong>.</p>
      <p>CV comparison: extraction is "detection for text". You find things, give them a class (a field name), and you will measure the result with the same ideas: correct, missed (false negative) and invented (false positive).</p>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. The pipeline</h2>
      <figure class="figure">
        <svg id="ie-flow" viewBox="0 0 760 210" role="img" aria-labelledby="ie-flow-title">
          <title id="ie-flow-title">Extraction pipeline: raw text, clean and chunk, LLM with schema, validate, normalize, store. A gold set measures the output and feeds improvements back to the prompt and schema.</title>
          <style>
            #ie-flow .b { fill: var(--accent-soft); stroke: var(--accent); }
            #ie-flow .g { fill: var(--panel); stroke: var(--strong-border); stroke-dasharray: 5 4; }
            #ie-flow .h { font: 700 14px sans-serif; fill: var(--accent); text-anchor: middle; }
            #ie-flow .t { font: 12px sans-serif; fill: var(--text); text-anchor: middle; }
            #ie-flow .a { stroke: var(--accent); stroke-width: 2; fill: none; marker-end: url(#ie-arrow); }
            #ie-flow .d { stroke: var(--strong-border); stroke-width: 1.5; fill: none; stroke-dasharray: 5 4; marker-end: url(#ie-arrow-g); }
          </style>
          <defs>
            <marker id="ie-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" /></marker>
            <marker id="ie-arrow-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--strong-border)" /></marker>
          </defs>
          <rect class="b" x="10" y="20" width="100" height="70" rx="6" /><text class="h" x="60" y="50">Raw text</text><text class="t" x="60" y="70">posts, emails</text>
          <rect class="b" x="138" y="20" width="100" height="70" rx="6" /><text class="h" x="188" y="50">Clean</text><text class="t" x="188" y="70">+ chunk if long</text>
          <rect class="b" x="266" y="20" width="100" height="70" rx="6" /><text class="h" x="316" y="50">LLM</text><text class="t" x="316" y="70">prompt + schema</text>
          <rect class="b" x="394" y="20" width="100" height="70" rx="6" /><text class="h" x="444" y="50">Validate</text><text class="t" x="444" y="70">rules, evidence</text>
          <rect class="b" x="522" y="20" width="100" height="70" rx="6" /><text class="h" x="572" y="50">Normalize</text><text class="t" x="572" y="70">dates, money</text>
          <rect class="b" x="650" y="20" width="100" height="70" rx="6" /><text class="h" x="700" y="50">Store</text><text class="t" x="700" y="70">DB, CSV</text>
          <path class="a" d="M110,55 L136,55" /><path class="a" d="M238,55 L264,55" /><path class="a" d="M366,55 L392,55" /><path class="a" d="M494,55 L520,55" /><path class="a" d="M622,55 L648,55" />
          <rect class="g" x="394" y="140" width="228" height="56" rx="6" /><text class="h" x="508" y="164">Gold set (20–50 docs)</text><text class="t" x="508" y="184">measure accuracy per field</text>
          <path class="d" d="M572,90 L572,138" />
          <path class="d" d="M394,168 L316,168 L316,92" /><text class="t" x="304" y="130" style="text-anchor:end">improve prompt</text><text class="t" x="304" y="146" style="text-anchor:end">and schema</text>
        </svg>
        <figcaption>The model is only one box. Validation, normalization and a gold set for measuring are what make extraction reliable.</figcaption>
      </figure>
      <ol>
        <li><strong>Clean:</strong> remove HTML, signatures and repeated headers. Shorter input is cheaper and less confusing.</li>
        <li><strong>LLM + schema:</strong> structured output with a Pydantic class (LLM in Practice - 6 and 7).</li>
        <li><strong>Validate:</strong> types, rules and an evidence check (section 3).</li>
        <li><strong>Normalize:</strong> one format for dates, money, city names and skill names, done in code.</li>
        <li><strong>Measure:</strong> compare with a small hand-labeled <strong>gold set</strong>, then improve the prompt and schema where errors are.</li>
      </ol>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Prompts and schemas that do not invent</h2>
      <p class="note"><strong>Libraries in this lesson:</strong> <code>openai</code> SDK, <code>pydantic</code>, and the <code>ask_structured()</code> helper from LLM in Practice - 7. Python's <code>unicodedata</code> for normalizing Vietnamese text.</p>
      <p>The biggest risk in extraction is a value that <em>looks</em> right but is not in the text. Four habits reduce it:</p>
      <ul>
        <li><strong>Allow "not found".</strong> Make fields nullable and add <code>"unknown"</code> to enums. Say in the prompt: "If the post does not say it, use null."</li>
        <li><strong>Ask for evidence.</strong> For important fields, ask the model to copy the exact source words. Then check in code that these words are really in the text.</li>
        <li><strong>Give format rules.</strong> Units, currency, date format, "as written" or "translated". Without rules, two correct answers can look different.</li>
        <li><strong>Add one tricky example</strong> (few-shot) for the case the model gets wrong most often.</li>
      </ul>
<pre class="output" data-lang="python"><code>from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field
<span></span>
class JobPost(BaseModel):
    model_config = ConfigDict(extra="forbid")
<span></span>
    title: str = Field(description="Job title exactly as written in the post")
    company: Optional[str] = Field(description="Company name, or null if not given")
    city: Optional[str] = Field(description="City in English without accents, e.g. 'Hanoi', or null")
    work_mode: Literal["onsite", "hybrid", "remote", "unknown"]
    salary_min: Optional[int] = Field(description="Monthly salary, full number, or null")
    salary_max: Optional[int] = Field(description="Monthly salary, full number, or null")
    currency: Optional[Literal["VND", "USD"]]
    salary_evidence: Optional[str] = Field(
        description="The exact words from the post that give the salary, copied without changes, or null")
    skills: list[str] = Field(description="Technical skills as short names, e.g. 'Python', 'PyTorch'")
<span></span>
SYSTEM = """You extract job information from job posts.
Rules:
- Use only information written in the post. If a field is not in the post, use null (or "unknown").
- Salary is monthly and written as a full number: "25 - 40 triệu" means 25000000 to 40000000 VND.
- salary_evidence: copy the exact words from the post. Do not rewrite or translate them."""
<span></span>
post = ("Tuyển AI Engineer (Computer Vision) - ABC Tech. Làm việc hybrid tại Hà Nội, "
        "3 ngày/tuần ở văn phòng. Lương 25 - 40 triệu/tháng. "
        "Yêu cầu: Python, PyTorch, OpenCV; biết Docker là lợi thế.")
<span></span>
job = ask_structured(JobPost, [
    {"role": "system", "content": SYSTEM},
    {"role": "user", "content": post},
])
<span></span>
# Cheap checks that catch invented values
problems = []
if job.salary_evidence and job.salary_evidence not in post:
    problems.append("salary_evidence is not in the post: the salary may be invented")
if job.salary_min is not None and job.salary_evidence is None:
    problems.append("salary given without evidence")
if job.salary_min and job.salary_max and job.salary_min &gt; job.salary_max:
    problems.append("salary_min is greater than salary_max")
print(job, problems)</code></pre>
      <p>Records with problems can go to a person for review, or be sent again to a stronger model.</p>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Measuring quality</h2>
      <p>You cannot improve what you do not measure. Label 20–50 documents by hand (the <strong>gold set</strong>), run your pipeline, and compare <strong>field by field</strong>. For each single-value field there are four outcomes:</p>
      <table>
        <thead><tr><th>Outcome</th><th>Gold</th><th>Model</th><th>CV comparison</th></tr></thead>
        <tbody>
          <tr><td>Correct</td><td>value or empty</td><td>same</td><td>true positive / true negative</td></tr>
          <tr><td>Wrong</td><td>value</td><td>different value</td><td>wrong class</td></tr>
          <tr><td>Missed</td><td>value</td><td>null</td><td>false negative</td></tr>
          <tr><td>Invented</td><td>empty</td><td>value</td><td>false positive</td></tr>
        </tbody>
      </table>
      <p>For list fields like <code>skills</code>, match items and compute <strong>precision</strong> (how many predicted items are right), <strong>recall</strong> (how many gold items were found) and <strong>F1</strong>, just like matching boxes to ground truth.</p>
      <p>Before comparing, <strong>normalize</strong>: lowercase, remove spaces, punctuation and Vietnamese accents. Otherwise "Ha Noi" vs "Hanoi" counts as an error and you waste time fixing the wrong thing.</p>
<pre class="output" data-lang="python"><code>import unicodedata
<span></span>
def norm(v):
    if v is None:
        return None
    s = unicodedata.normalize("NFD", str(v).replace("đ", "d").replace("Đ", "D"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")   # remove accents
    return "".join(c for c in s.lower() if c.isalnum())             # remove spaces and punctuation
<span></span>
def score_field(gold, pred):
    g, p = norm(gold), norm(pred)
    if g is None:
        return "correct" if p is None else "invented"
    if p is None:
        return "missed"
    return "correct" if g == p else "wrong"
<span></span>
def score_list(gold, pred):
    g, p = {norm(x) for x in gold}, {norm(x) for x in pred}
    tp = len(g &amp; p)
    precision = tp / len(p) if p else 1.0
    recall = tp / len(g) if g else 1.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return precision, recall, f1</code></pre>
      <p>Look at the errors, not only the score. An invented city or salary usually points to a missing rule in the prompt ("use null if the text does not say"); a translated job title usually points to an unclear field description.</p>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Long documents, cost and privacy</h2>
      <ul>
        <li><strong>Long documents:</strong> split into chunks with a small overlap, extract from each chunk, then merge in code: remove duplicates and keep the chunk id so you know where each value came from. For single facts (like a contract date), ask the model per chunk and keep the answer that has evidence.</li>
        <li><strong>Cost:</strong> extraction often runs on thousands of documents. Use a small or local model first and send only failed or suspicious records to a larger model (a <em>cascade</em>). For offline jobs, batch APIs are cheaper (about half price at OpenAI). Cache results by a hash of the input text.</li>
        <li><strong>Privacy:</strong> CVs, invoices and emails contain personal data. A local model (LLM Basics - 11 and 12) keeps the data on your machine.</li>
        <li><strong>Scans and photos:</strong> if the input is an image, you need OCR or a vision model first. That is the topic of the next lesson group (multimodal input).</li>
      </ul>
      </section>
      <section class="chapter" id="section-6">
      <h2>6. Exercise</h2>
      <p>This is the main exercise for structured output. It uses everything from LLM in Practice - 6 to 9.</p>
      <ol>
        <li>Collect 20 messy texts of one kind: job posts or receipts. Mix Vietnamese and English, and include some with missing fields.</li>
        <li>Label them by hand into a JSON file: this is your gold set.</li>
        <li>Run four methods: prompt only, JSON mode, JSON schema, and constrained decoding (outlines or vLLM).</li>
        <li>For each method, report: the <strong>failure rate</strong> (no valid object after retries), field accuracy, invented count, and skills F1, using the scoring code above.</li>
        <li>Read the 5 worst records. Change one thing (a rule in the prompt, a field description, or one few-shot example) and run again. Did the invented count go down?</li>
      </ol>
      </section>
      <section class="chapter" id="section-7">
      <h2>Key takeaways</h2>
      <ul>
        <li>Extraction turns messy text into records. The pipeline is: <strong>clean → LLM + schema → validate → normalize → store</strong>, measured against a gold set.</li>
        <li>Reduce invented values with <strong>nullable fields</strong>, clear <strong>"use only the text"</strong> rules and an <strong>evidence</strong> field checked in code.</li>
        <li>Score per field as correct, wrong, missed or invented, and lists with <strong>precision, recall and F1</strong>. Normalize first.</li>
        <li>Chunk long documents, use cascades and batch APIs for cost, and local models for private data.</li>
      </ul>
      </section>
