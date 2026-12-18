# English Reading Rules

These pages help Alan practice English. They are separate from the AI
lessons: the rules in `ai_agens_rules.md` (Mission, "Must know / Nice to
read", Code Examples) do not apply to them. The general rules in
`CLAUDE.md` do.

There are two sub topics: **IT Office** and **Design Office**. The shared
rules apply to both. Then follow the rules of the reading's sub topic.

## Shared Rules
- Each reading belongs to one sub topic. If Alan does not say which one,
  ask before writing.
- One Markdown file per reading in `src/content/lessons/english/`, with
  `kind: "reading"`, `topic: "English Reading"` and the next `num` (both
  sub topics share one numbering).
- Readings are listed on `/english/` and are not on the AI agent path.
- Tags: `"English Reading"` and the sub topic, `"IT Office"` or
  `"Design Office"`.
- Content: a daily conversation in the office of the sub topic. Give each
  reading one clear situation (a problem, a decision or a story), and do
  not repeat the situation of an earlier reading.
- People in the conversation, examples and exam are only the four people
  of the sub topic (see "People" below). Do not use other names, and do
  not mix the two teams.
- The purpose is to improve reading skill, so the conversation does not
  need Simple English. Write real "English in use", the way people
  really talk at work: idioms, phrasal verbs, advanced words and
  advanced grammar are all fine. Explain the difficult ones in `words`
  and `grammar`; keep those explanations in Simple English.
- Sections, in this order, with these ids:
  1. `conversation`: the people, then the chat. Mark difficult words
     with `<mark>`.
  2. `words`: every marked word, with its English meaning, an example
     and the Vietnamese meaning.
  3. `grammar`: difficult grammar taken from the conversation, each
     pattern with a short note in Vietnamese.
  4. `takeaways`: key takeaways.
- Word practice: every reading has a "Practice the words" section right
  after `words`, made with SurveyJS (`WordPractice.astro` and
  `src/lib/word-practice.js`). `ReadingArticle.astro` adds it.
  - Three question types: choose the Vietnamese from English, choose the
    English from Vietnamese, type the English from Vietnamese.
  - The questions are made from the word cards in `words` (`<h3>` = the
    English, `class="vi"` = the Vietnamese). Never write question data or
    copy the logic for one reading.
  - Keep SurveyJS's own style; the 5 soft colors do not apply to it.
  - No backend: do not save or send any answers or results.
  - Load SurveyJS only when the reader presses Start, because it is large.
- Exam: 5 questions with 5 choices each and answer explanations, in the
  `quiz` front matter. Mix reading, vocabulary and grammar questions.
- Design: colorful, with at most 5 soft colors (sky, peach, mint,
  lavender, butter, defined in `src/styles/reading.css`). Do not add
  other colors. Check both light and dark mode.
- Do not use the AI lesson style here: no level badges, number labels or
  numbered contents box. Use `ReadingArticle.astro` and `reading.css`.
- The file name is the URL (`/lessons/<file-name>/`, without `english/`),
  so it must be different from every other lesson file name.
- Copy the structure of `english/english-standup-meeting.md` for a new
  reading.
- Words: choose mostly general office English that is useful in any job,
  plus about 3–5 words from the field of the sub topic.
- Word list: `word_list.md` keeps the difficult words of all readings, for
  both sub topics.
  - Before writing a new reading, pick a few random words (about 3–5)
    from it and use them naturally in the new conversation, so Alan
    meets old words again.
  - After generating a page, add its difficult words (from `words`) to
    the list: same line, separated by `; `, words only (no meanings),
    no duplicates.

## IT Office
- Place: a small software/AI team that builds and runs AI products.
- People: Vincent = team lead, Alan = AI engineer, Khoi = backend
  developer, Truong = product manager.
- Situations: stand-up, code review, bug or incident, release, sprint
  planning, choosing a model or tool, customer demo, estimates, technical
  debt, onboarding.
- Field words: for example pull request, roll back, benchmark, root cause,
  workaround, outage, backlog, edge case.
- Technical facts must be correct and fit the AI agent lessons, but the
  reader must not need them to follow the story or answer the exam.

## Design Office
- Place: a small design studio that makes apps, websites and brands for
  clients (UI/UX and graphic design).
- People:
  - Hama = design lead.
  - Khoa = visual and graphic designer.
  - Binh = product and UI/UX designer.
  - Alan = IT support and product manager: helps with computers, software
    and files, plans the work and talks to the clients.
- Situations: client brief, design critique, choosing a logo, color or
  font, unclear client feedback, too many revisions, user testing, design
  handoff to developers, pitching an idea, a tight deadline, an IT problem
  (lost files, a broken tool, a software license).
- Field words: for example mockup, wireframe, prototype, white space,
  typeface, mood board, brand guidelines, deliverable, revision, handoff.
- Show the language of design talk: giving and taking feedback politely,
  explaining a choice, and disagreeing with a client.
- Describe the design in words, so the reader can follow without seeing
  it. Do not add images, and do not use real brands or clients.
- Keep software and AI terms out, unless the situation needs them (for
  example a handoff to developers or an IT problem).
