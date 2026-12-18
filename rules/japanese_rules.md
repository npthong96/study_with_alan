# Japanese Lesson Rules

These pages help Alan learn Japanese. They are separate from the AI lessons:
the rules in `ai_agens_rules.md` (Mission, "Must know / Nice to read", Code
Examples) do not apply to them. The general rules in `CLAUDE.md` do.

## Standard structure

- `src/content/lessons/japanese_hira/hiragana-01-vowels.md` is the standard.
  Every hiragana lesson has the same parts, in the same order, with the same
  HTML and class names. Open it before writing a new lesson.
- Follow the lessons in `hiragana_path.md`: one page for each lesson, in the same order,
  with the same new characters (at most 5).
- A page has three parts, and nothing else:
  1. **Introduction** (front matter): title, short intro and three objectives.
  2. **Characters** (the only section in the file): the cards, then a note about
     characters that look alike.
  3. **Practice**: added by `ReadingArticle.astro`; do not write it in the file.
- No word cards, other exercises, key takeaways or exam.

## Template

```md
---
title: "Hiragana N: <group> <the new characters>"
description: "<one sentence: what the reader learns>"
date: YYYY-MM-DD
topic: "Hiragana"
num: N
kind: "japanese"
tags:
  - "Japanese"
readingTime: 10
intro: "<2–4 short sentences: what is new today and how it connects to earlier lessons>"
objectives:
  - "Say and recognize <characters>."
  - "Write the <number> characters with the correct stroke order."
  - "Read short words made from these characters."
kanaWords:
  - { ja: "いえ", romaji: "ie", vi: "nhà" }
---

<section id="characters">
<h2>The <number> characters</h2>
<p>Say each sound aloud, short and clear. Then write the character five times on paper, one stroke at a time, in the order of the numbers.</p>
<ul class="words">
  <li><h3 class="kana" lang="ja">い</h3><p class="sound">i</p><p>like <em>i</em> in Vietnamese “đi”</p><ol><li>A long line down on the left, with a small hook at the end.</li><li>A shorter line on the right.</li></ol></li>
</ul>
<p><strong>Do not mix up <span lang="ja">あ</span> and <span lang="ja">お</span>.</strong> <how to tell them apart></p>
</section>
```

## Front matter

- File name: `hiragana-NN-<topic>.md` (for example `hiragana-01-vowels.md`). It
  is the URL, so it must be different from every other lesson file name.
- `num`: the lesson number in `hiragana_path.md`.
- `kanaWords`: the lesson's practice words from `hiragana_path.md`. Leave out a word that
  is only one of the new characters (for example え). Use only characters
  already learned, and write `romaji` character by character (きのう = `kinou`).

## Character cards

- One card for each new character, in the usual order (a, i, u, e, o). Each card
  has, in this order:
  1. the character (`class="kana"`),
  2. its romaji only (`class="sound"`), because the practice uses this text,
  3. one line with a similar Vietnamese sound,
  4. a numbered list with one item for each stroke, in the correct stroke order.
- After the cards, write a short note about characters that look alike, with
  the tip from `hiragana_path.md`. Leave it out if there are none.
- Write in Simple English.

## Review lessons

Lessons with no new characters, for example lesson 4.

- Same three parts, named `hiragana-NN-review-N.md`. Copy
  `hiragana-04-review-1.md`.
- Show the characters learned since the last review on small cards
  (`<ul class="words review">`): only the character and its romaji, with no
  Vietnamese sound and no strokes.
- Ask the reader to write them from memory before looking at the cards.

## Practice

- It is made with SurveyJS (`WordPractice.astro` and `src/lib/kana-practice.js`)
  from the cards and `kanaWords`. Never write question data or copy the logic
  for one lesson.
- Two question types, mixed in each round: hiragana to alphabet (type it) and
  alphabet to hiragana (choose it).

## Design and checks

- Use `ReadingArticle.astro` and `reading.css`, with the same 5 soft colors as
  the English readings. Do not add styles for one lesson.
- Put `lang="ja"` on Japanese text in the section, as in the template.
- After adding a lesson, run the production build, play one practice round, and
  check both light and dark mode.
