// Word practice, built with SurveyJS (survey-core + survey-js-ui).
// initPractice runs the rounds for any "deck": { words, types, buildQuestion, isTypedCorrect, pair }.
// This file has the deck for English readings; the hiragana deck is in kana-practice.js.
// The English words come from the word cards on the page, so a reading needs no extra data.
// Nothing is saved or sent anywhere: the results are gone when the page is closed.
// The questions, buttons, messages and result page use SurveyJS's own style (Alan's rule).
//
// One round asks every word once. The question type of a word changes each round,
// so after one round per type (three in English) every word was practiced in all the ways.

import surveyCss from "survey-core/survey-core.min.css?url";

const TYPES = ["en-vi", "vi-en", "type-en"];
export const CHOICES = 4;

/** Read { en, vi } from the word cards: <li><h3>word</h3> ... <p class="vi">meaning</p></li> */
export function readWords(root = document) {
  return [...root.querySelectorAll(".words li")].map((li) => ({
    en: li.querySelector("h3").textContent.trim(),
    vi: li.querySelector(".vi").textContent.trim(),
  }));
}

/** Ignore capital letters, spaces, hyphens and a leading "to": "Trade off" = "trade-off". */
const normalize = (text) => text.trim().toLowerCase().replace(/^to\s+/, "").replace(/[^a-z0-9]/g, "");
export const isTypedCorrect = (typed, word) => normalize(typed) === normalize(word.en);

/** First letter of each word, as a hint: "run into" -> "r__ i___" */
const hint = (text) => text.replace(/[a-z0-9]+/gi, (w) => w[0] + "_".repeat(w.length - 1));

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Settings for every question in every deck. */
export const commonSettings = {
  isRequired: true, requiredErrorText: "Please answer first.", descriptionLocation: "underInput",
};

/** The SurveyJS question for one English word. */
function buildQuestion({ word, type }, allWords, name) {
  const common = { ...commonSettings, name };
  if (type === "type-en") {
    return {
      ...common, type: "text", title: `Type in English: “${word.vi}”`,
      placeholder: hint(word.en), textUpdateMode: "onTyping", autocomplete: "off",
    };
  }
  const key = type === "en-vi" ? "vi" : "en"; // the language of the choices
  const others = shuffle(allWords.filter((w) => w[key] !== word[key])).slice(0, CHOICES - 1);
  return {
    ...common, type: "radiogroup",
    title: type === "en-vi" ? `What does “${word.en}” mean?` : `Which word or phrase means “${word.vi}”?`,
    choices: shuffle([word, ...others]).map((w) => w[key]),
    correctAnswer: word[key],
  };
}

// missed: [word, meaning] pairs
function resultHtml(total, missed) {
  const list = missed.map(([word, meaning]) => `<li><b>${escapeHtml(word)}</b>: ${escapeHtml(meaning)}</li>`).join("");
  return `<h3>Score: ${total - missed.length} / ${total}</h3>` + (list && `<p>To learn again:</p><ul>${list}</ul>`);
}

/** Add the SurveyJS style sheet to the page (once) and wait until it is ready. */
function loadCss(href) {
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = resolve;
    link.onerror = () => {
      link.remove();
      reject(new Error(`Could not load ${href}`));
    };
    document.head.append(link);
  });
}

// SurveyJS is large, so its code and styles are downloaded only when the reader starts.
async function loadSurveyJS() {
  const [core, ui, light, dark] = await Promise.all([
    import("survey-core"),
    import("survey-js-ui"),
    import("survey-core/themes/default-light"),
    import("survey-core/themes/default-dark"),
    loadCss(surveyCss),
  ]);
  return { Model: core.Model, renderSurvey: ui.renderSurvey, light: light.default, dark: dark.default };
}

export const initWordPractice = (container) =>
  initPractice(container, {
    words: readWords(), types: TYPES, buildQuestion, isTypedCorrect, pair: (w) => [w.en, w.vi],
  });

export function initPractice(container, deck) {
  const allWords = deck.words;
  const find = (name) => container.querySelector(`[data-practice="${name}"]`);
  const surveyEl = find("survey");
  const root = document.documentElement;

  let lib;
  let survey;
  let round = 0;
  let missed = [];

  const applyTheme = () => survey?.applyTheme(root.dataset.theme === "dark" ? lib.dark : lib.light);
  new MutationObserver(applyTheme).observe(root, { attributeFilter: ["data-theme"] });

  async function start(words) {
    lib ??= await loadSurveyJS();
    // The type depends on the word's place on the page, so it changes every round.
    const tasks = shuffle(words).map((word) => ({ word, type: deck.types[(allWords.indexOf(word) + round) % deck.types.length] }));
    if (words === allWords) round += 1; // practicing missed words does not count as a round
    missed = [];

    survey = new lib.Model({
      showQuestionNumbers: "off",
      requiredMark: "",
      showProgressBar: true,
      progressBarType: "questions",
      showPrevButton: false,
      pageNextText: "Check",
      completeText: "Check",
      pages: tasks.map((task, i) => ({ elements: [deck.buildQuestion(task, allWords, `q${i}`)] })),
    });
    applyTheme();

    // First click on the button: check the answer and stay on the page. Second click: go on.
    const checkFirst = (_, options) => {
      const question = survey.currentPage.questions[0];
      if (question.readOnly) return;
      options.allow = false;
      const { word } = tasks[survey.currentPageNo];
      const ok = question.getType() === "text" ? deck.isTypedCorrect(question.value, word) : question.value === question.correctAnswer;
      if (!ok) missed.push(word);
      question.readOnly = true;
      question.description = `${ok ? "✓ Correct." : "✗ Incorrect."} ${deck.pair(word).join(": ")}`;
      survey.pageNextText = "Next";
      survey.completeText = "See result";
      find("status").textContent = question.description; // read aloud by screen readers
    };
    survey.onCurrentPageChanging.add(checkFirst);
    survey.onCompleting.add(checkFirst);
    survey.onCurrentPageChanged.add(() => {
      survey.pageNextText = "Check";
      survey.completeText = "Check";
      find("status").textContent = "";
    });
    survey.onComplete.add(() => {
      survey.completedHtml = resultHtml(tasks.length, missed.map(deck.pair));
      find("after").hidden = false;
      find("retry").hidden = missed.length === 0;
    });

    // Each round needs its own element: SurveyJS cannot draw twice into the same one.
    const box = document.createElement("div");
    surveyEl.replaceChildren(box);
    lib.renderSurvey(survey, box);
    find("intro").hidden = true;
    find("after").hidden = true;
  }

  async function startSafely(button, words) {
    button.disabled = true;
    try {
      await start(words);
      find("error").hidden = true;
    } catch (error) {
      console.error(error);
      lib = undefined; // try the download again on the next click
      find("error").hidden = false;
    } finally {
      button.disabled = false;
    }
  }

  // Enter works like the button while typing or choosing.
  surveyEl.addEventListener("keydown", (event) => {
    const isAnswer = event.target.matches('input[type="text"], input[type="radio"]');
    if (event.key !== "Enter" || event.isComposing || !isAnswer) return;
    event.preventDefault();
    if (survey.isLastPage) survey.completeLastPage();
    else survey.nextPage();
  });
  find("start").addEventListener("click", (e) => startSafely(e.currentTarget, allWords));
  find("again").addEventListener("click", (e) => startSafely(e.currentTarget, allWords));
  find("retry").addEventListener("click", (e) => startSafely(e.currentTarget, missed));
}
