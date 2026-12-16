// Hiragana practice for Japanese lessons. The rounds, scoring and retry come from word-practice.js.
// Two question types: read hiragana (type the letters) and choose the hiragana for some letters.
// Single characters come from the cards on the page; whole words come from the lesson's front matter.

import { CHOICES, commonSettings, initPractice, shuffle } from "./word-practice.js";

/** Read { ja, romaji } from the character cards: <li><h3 class="kana">あ</h3><p class="sound">a</p> ... </li> */
const readCharacters = () =>
  [...document.querySelectorAll("#characters .words > li")].map((li) => ({
    ja: li.querySelector(".kana").textContent.trim(),
    romaji: li.querySelector(".sound").textContent.trim(),
  }));

/** "きょう" -> ["きょ", "う"]: a small ゃ, ゅ or ょ belongs to the character before it. */
const split = (text) => text.match(/.[ゃゅょ]|./gu);
/** Characters with the same sound must not be in the same list of choices. */
const sound = (text) => text.replaceAll("を", "お").replaceAll("ぢ", "じ").replaceAll("づ", "ず");

/** Wrong choices: the same word with one or two characters changed, so every character counts. */
function wrongChoices(item, items) {
  const pool = [...new Set(items.flatMap((i) => split(i.ja)))];
  const right = split(item.ja);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const wrong = new Map(); // sound -> text, so no two choices sound the same
  for (let tries = 0; wrong.size < CHOICES - 1 && tries < 200; tries++) {
    const parts = [...right];
    parts[Math.floor(Math.random() * parts.length)] = pick(pool);
    if (parts.length > 2) parts[Math.floor(Math.random() * parts.length)] = pick(pool);
    const text = parts.join("");
    if (sound(text) !== sound(item.ja)) wrong.set(sound(text), text);
  }
  return [...wrong.values()];
}

function buildQuestion({ word: item, type }, items, name) {
  if (type === "ja-abc") {
    return {
      ...commonSettings, name, type: "text", title: `Type in the alphabet: ${item.ja}`,
      textUpdateMode: "onTyping", autocomplete: "off",
    };
  }
  return {
    ...commonSettings, name, type: "radiogroup", title: `Which one is “${item.romaji}” in hiragana?`,
    choices: shuffle([item.ja, ...wrongChoices(item, items)]),
    correctAnswer: item.ja,
  };
}

/** Ignore capital letters, spaces and hyphens: "A-o i" = "aoi". */
const normalize = (text) => text.toLowerCase().replace(/[\s-]/g, "");

/** words: [{ ja, romaji, vi }] from the front matter */
export const initKanaPractice = (container, words) =>
  initPractice(container, {
    words: [...readCharacters(), ...words],
    types: ["ja-abc", "abc-ja"],
    buildQuestion,
    isTypedCorrect: (typed, item) => normalize(typed) === normalize(item.romaji),
    pair: (item) => [item.ja, item.vi ? `${item.romaji} (${item.vi})` : item.romaji],
  });
