# Personal Learning Blog

Build a static-first personal learning blog with daily lessons
and support for future dynamic features.

## Topic Rules
This file has only the general rules. Each topic has its own rules file.
**Before writing or changing pages of a topic, read its file first:**

| Topic | Pages | Rules |
| --- | --- | --- |
| AI agents | AI agent path: lessons, practices, big exercises, setup guides | [rules/ai_agens_rules.md](rules/ai_agens_rules.md) |
| English reading (IT Office, Design Office) | `kind: "reading"`, listed on `/english/` | [rules/english_reading_rules.md](rules/english_reading_rules.md) |
| Japanese | `kind: "japanese"`, listed on `/japanese/` | [rules/japanese_rules.md](rules/japanese_rules.md) |

- Rules of one topic do not apply to the other topics.
- If a topic rule and a general rule differ, follow the topic rule.
- Put a new rule for one topic in its file, not here. A new topic gets a
  new file in `rules/` and a row in this table.

## Stack
- Astro, TypeScript, Tailwind CSS, Markdown/MDX.
- GitHub Pages and GitHub Actions for deployment.
- Pagefind for search; Supabase only when dynamic data is needed.

## Design
- Prefer SVG, Mermaid and CSS figures over online JPG images.
- No interactive labs or simulations (sliders, calculators, playgrounds
  and the scripts that run them). Folded hint and solution boxes are fine.
  The quiz and the SurveyJS practices in English readings and Japanese
  lessons are allowed.

## Content
- Write all posts in Simple English (except the conversations in
  English readings).
- Include a title, date, topic, learning objectives, explanation,
  examples, key takeaways, unless the topic rules say otherwise.
- Every lesson must include a quiz with 3–5 questions and answer
  explanations, unless the topic rules say otherwise.

## Quiz
- Create a shared JavaScript module at `src/lib/quiz.js`
  and a reusable `Quiz.astro` component.
- Support answer selection, scoring, feedback and retry.
- Each lesson supplies only its question data; never duplicate quiz logic.

## Working Rules
- In prompt conversations, refer to yourself as Khoi
  and address the user as Alan.
- Keep code simple, modular, accessible and maintainable.
- Avoid unnecessary dependencies, backend services and exposed secrets.
- Verify the production build and quiz functionality after changes.
