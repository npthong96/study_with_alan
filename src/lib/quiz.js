// Shared quiz logic. Every lesson passes only its question data.
// This is a classic script (not an ES module), so it also works when a page
// is opened straight from disk (file://).
//
// Usage:
//   <script src="../src/lib/quiz.js"></script>
//   <script>
//     initQuiz(document.getElementById("quiz"), [
//       { question: "…", options: ["A", "B", "C"], answer: 1, explanation: "…" },
//     ]);
//   </script>
//
// `answer` is the index of the correct option.

(function () {
function initQuiz(container, questions) {
  const id = container.id || "quiz";
  container.classList.add("quiz");

  const form = document.createElement("form");
  form.noValidate = true;

  const items = questions.map((q, qi) => {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "quiz-question";

    const legend = document.createElement("legend");
    legend.textContent = `${qi + 1}. ${q.question}`;
    fieldset.append(legend);

    q.options.forEach((text, oi) => {
      const label = document.createElement("label");
      label.className = "quiz-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = `${id}-q${qi}`;
      input.value = String(oi);
      label.append(input, " ", text);
      fieldset.append(label);
    });

    const feedback = document.createElement("p");
    feedback.className = "quiz-feedback";
    feedback.hidden = true;
    fieldset.append(feedback);

    form.append(fieldset);
    return { q, fieldset, feedback };
  });

  const actions = document.createElement("div");
  actions.className = "quiz-actions";
  const submit = button("Check answers", "submit");
  const retry = button("Try again", "button");
  retry.hidden = true;
  const score = document.createElement("p");
  score.className = "quiz-score";
  score.setAttribute("aria-live", "polite");
  actions.append(submit, retry, score);
  form.append(actions);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let correct = 0;
    let answered = 0;

    items.forEach(({ q, fieldset, feedback }) => {
      const picked = fieldset.querySelector("input:checked");
      const ok = picked !== null && Number(picked.value) === q.answer;
      if (ok) correct += 1;

      fieldset.querySelectorAll(".quiz-option").forEach((label, oi) => {
        label.classList.toggle("is-correct", oi === q.answer);
        label.classList.toggle("is-wrong", picked !== null && oi === Number(picked.value) && !ok);
        label.querySelector("input").disabled = true;
      });

      if (picked) answered += 1;
      const status = ok ? "Correct." : picked ? "Incorrect." : "Not answered.";
      feedback.textContent = `${status} ${q.explanation}`;
      feedback.className = `quiz-feedback ${ok ? "correct" : "incorrect"}`;
      feedback.hidden = false;
    });

    score.textContent = `Score: ${correct} / ${items.length} (${answered} answered)`;
    submit.hidden = true;
    retry.hidden = false;
    retry.focus();
  });

  retry.addEventListener("click", () => {
    form.reset();
    items.forEach(({ fieldset, feedback }) => {
      fieldset.querySelectorAll(".quiz-option").forEach((label) => {
        label.classList.remove("is-correct", "is-wrong");
        label.querySelector("input").disabled = false;
      });
      feedback.hidden = true;
    });
    score.textContent = "";
    submit.hidden = false;
    retry.hidden = true;
    form.querySelector("input")?.focus();
  });

  container.replaceChildren(form);
}

function button(text, type) {
  const el = document.createElement("button");
  el.type = type;
  el.textContent = text;
  el.className = "btn";
  return el;
}

window.initQuiz = initQuiz;
})();
