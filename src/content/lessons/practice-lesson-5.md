---
title: "Turn Five Receipts into Clean Records"
description: "Small practice for Lesson 5: design a receipt schema, extract five mixed Vietnamese and English receipts with validation and retries, and score the result against gold answers."
date: 2026-12-12
topic: "LLM in Practice"
num: 10
kind: "practice"
label: "Practice - Lesson 5"
tags:
  - "LLM in Practice"
readingTime: 10
intro: "This short practice puts Lesson 5 (LLM in Practice - 6 to 10) together. You get five real-looking receipts and their correct answers. Your job: design the schema, extract the data with validation and retries, and measure how many fields are right. It takes about one to two hours."
objectives:
  - "Design a receipt schema that follows the schema rules."
  - "Extract records with structured output, Pydantic validation and a retry loop."
  - "Check a business rule (items + adjustments = total) in code."
  - "Score your output field by field against gold answers."
---

      <section class="chapter" id="section-1">
      <h2>1. The task</h2>
      <p>Extract each receipt into one record with: <strong>store</strong>, <strong>date</strong> (YYYY-MM-DD or null), <strong>currency</strong>, <strong>items</strong> (name, quantity, unit price), <strong>adjustments</strong> (tax, shipping, discount; discounts are negative) and <strong>total</strong>. The rule: the items plus the adjustments must equal the total.</p>
<pre class="output" data-lang="python"><code>RECEIPTS = [
    "HÓA ĐƠN BÁN LẺ - Quán Cà Phê Gió\nNgày: 05/12/2026\n2 x Bạc xỉu 35.000\n"
    "1 x Bánh mì trứng 25.000\nTổng cộng: 95.000đ",
<span></span>
    "Receipt #A-2291 Sunny Mart 2026-12-01. Milk 1L x3 @ 32,000; Eggs (10) x1 @ 38,000; "
    "Subtotal 134,000; VAT 8% 10,720; TOTAL 144,720 VND",
<span></span>
    "Phở Hà Nội 24h — 03/12/2026 — 1 phở bò tái 55k, 1 trà đá 5k, phí ship 15k. "
    "Thanh toán: 75k",
<span></span>
    "Invoice INV-0042 from CloudBox Ltd. Date: Dec 2, 2026. Pro plan (1 month) 1 x 12.00 USD. "
    "Discount -2.00 USD. Total due: 10.00 USD",
<span></span>
    "Cảm ơn quý khách! Nhà sách Ánh Dương. 1 x Sổ tay A5 45.000; 2 x Bút bi 7.000. Tổng: 59.000đ",
]</code></pre>
      <p>The correct answers (the gold set):</p>
<pre class="output" data-lang="python"><code>GOLD = [
    {"store": "Quán Cà Phê Gió", "date": "2026-12-05", "currency": "VND", "total": 95000,
     "items": [["Bạc xỉu", 2, 35000], ["Bánh mì trứng", 1, 25000]], "adjustments": []},
    {"store": "Sunny Mart", "date": "2026-12-01", "currency": "VND", "total": 144720,
     "items": [["Milk 1L", 3, 32000], ["Eggs (10)", 1, 38000]], "adjustments": [["VAT 8%", 10720]]},
    {"store": "Phở Hà Nội 24h", "date": "2026-12-03", "currency": "VND", "total": 75000,
     "items": [["Phở bò tái", 1, 55000], ["Trà đá", 1, 5000]], "adjustments": [["Phí ship", 15000]]},
    {"store": "CloudBox Ltd.", "date": "2026-12-02", "currency": "USD", "total": 10.0,
     "items": [["Pro plan (1 month)", 1, 12.0]], "adjustments": [["Discount", -2.0]]},
    {"store": "Nhà sách Ánh Dương", "date": None, "currency": "VND", "total": 59000,
     "items": [["Sổ tay A5", 1, 45000], ["Bút bi", 2, 7000]], "adjustments": []},
]</code></pre>
      </section>
      <section class="chapter" id="section-2">
      <h2>2. Steps</h2>
      <ol>
        <li>Write Pydantic classes <code>Item</code>, <code>Adjustment</code> and <code>Receipt</code> following the ten schema rules (LLM in Practice - 10).</li>
        <li>Add a <code>model_validator</code> that checks items + adjustments = total (LLM in Practice - 7).</li>
        <li>Extract all five receipts with <code>ask_structured()</code> and JSON schema output (LLM in Practice - 6 and 7). Log how many attempts each one needed.</li>
        <li>Score each receipt against <code>GOLD</code>: store, date, currency and total per field, plus "items correct" (same names, quantities and prices after normalizing) (LLM in Practice - 9).</li>
        <li>Find the receipt with the most errors. Change <strong>one</strong> thing (a field description, a rule in the prompt, or one example) and run again.</li>
      </ol>
      </section>
      <section class="chapter" id="section-3">
      <h2>3. Hints</h2>
      <ul>
        <li>Each receipt has one trap: Vietnamese thousands dots (<code>35.000</code>), VAT (receipt 2), "k" for thousands and a shipping fee (receipt 3), a negative discount (receipt 4), and no date (receipt 5).</li>
        <li>Write the number rules in the system prompt: "35.000 and 35k both mean 35000".</li>
        <li>The date must be <code>Optional</code>; otherwise the model will invent one for receipt 5.</li>
        <li>Compare money with a small tolerance (<code>abs(a - b) &lt; 0.01</code>), not with <code>==</code>.</li>
        <li>For item names, use the <code>norm()</code> function from LLM in Practice - 9 so "Bạc xỉu" and "bac xiu" match.</li>
        <li>If the model keeps failing the total rule, print its items and adjustments: the problem is usually a missing adjustment, not bad arithmetic.</li>
      </ul>
      </section>
      <section class="chapter" id="section-4">
      <h2>4. Check yourself</h2>
      <ul>
        <li>All five receipts give a valid <code>Receipt</code> object (with at most 2 retries each).</li>
        <li>You have a small table: receipt, attempts, fields correct out of 4, items correct (yes/no).</li>
        <li>Receipt 5 has <code>date = null</code>, not an invented date.</li>
        <li>You can explain the one change you made in step 5 and what it fixed.</li>
      </ul>
      <p>A 7B local model usually gets most fields right. The most common mistakes are store names (extra words like "HÓA ĐƠN BÁN LẺ") and adjustments that are counted as items.</p>
      </section>
      <section class="chapter" id="section-5">
      <h2>5. Solution sketch</h2>
      <p>Try it yourself first. Open this only if you get stuck.</p>
      <details class="lab">
        <summary>Show a solution sketch</summary>
<pre class="output" data-lang="python"><code>from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator
<span></span>
class Item(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(description="Product name as written, without quantity or price")
    quantity: int = Field(gt=0, description="How many")
    unit_price: float = Field(ge=0, description="Price of ONE item as a full number")
<span></span>
class Adjustment(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(description="For example VAT, shipping fee, discount")
    amount: float = Field(description="Full number; negative for discounts")
<span></span>
class Receipt(BaseModel):
    model_config = ConfigDict(extra="forbid")
    store: str = Field(description="Shop or company name only, without words like 'receipt'")
    date: Optional[str] = Field(description="YYYY-MM-DD, or null if the receipt has no date")
    currency: Literal["VND", "USD", "EUR"]
    items: list[Item] = Field(max_length=50, description="Products bought; not tax, fees or discounts")
    adjustments: list[Adjustment] = Field(
        max_length=10, description="Tax, fees and discounts; empty list if none")
    total: float = Field(description="The final amount paid, as a full number")
<span></span>
    @model_validator(mode="after")
    def totals_match(self):
        expected = sum(i.quantity * i.unit_price for i in self.items) + sum(
            a.amount for a in self.adjustments)
        if abs(expected - self.total) &gt; 0.01:
            raise ValueError(f"items + adjustments = {expected}, but total = {self.total}")
        return self
<span></span>
SYSTEM = """Extract the receipt.
- Money as full numbers: 35.000, 35,000 and 35k all mean 35000.
- Tax, shipping fees and discounts go in adjustments, not in items.
- Use null for a date that is not on the receipt."""
<span></span>
def items_match(gold_items, pred_items) -&gt; bool:
    g = sorted((norm(n), q, round(p, 2)) for n, q, p in gold_items)
    p = sorted((norm(i.name), i.quantity, round(i.unit_price, 2)) for i in pred_items)
    return g == p
<span></span>
for text, gold in zip(RECEIPTS, GOLD):
    r = ask_structured(Receipt, [{"role": "system", "content": SYSTEM},
                                 {"role": "user", "content": text}])
    fields = {
        "store": score_field(gold["store"], r.store),
        "date": score_field(gold["date"], r.date),
        "currency": score_field(gold["currency"], r.currency),
        "total": "correct" if abs(gold["total"] - r.total) &lt; 0.01 else "wrong",
    }
    ok = sum(v == "correct" for v in fields.values())
    print(f"{gold['store']:22} fields {ok}/4  items {items_match(gold['items'], r.items)}  {fields}")</code></pre>
      <p><code>ask_structured()</code> is from LLM in Practice - 7; <code>norm()</code> and <code>score_field()</code> are from LLM in Practice - 9.</p>
      </details>
      </section>
