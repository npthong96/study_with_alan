# Personal Learning Blog

Build a static-first personal learning blog with daily lessons
and support for future dynamic features.

## Stack
- Astro, TypeScript, Tailwind CSS, Markdown/MDX.
- GitHub Pages and GitHub Actions for deployment.
- Pagefind for search; Supabase only when dynamic data is needed.

## Design
- Prefer SVG, Mermaid, CSS and interactive simulations over online JPG images.

## Content
- Write all posts in Simple English.
- Include a title, date, topic, learning objectives, explanation,
  examples, key takeaways and references where relevant.
- Every lesson must include a quiz with 3–5 questions and answer explanations.

## Quiz
- Create a shared JavaScript module at `src/lib/quiz.js`
  and a reusable `Quiz.astro` component.
- Support answer selection, scoring, feedback and retry.
- Each lesson supplies only its question data; never duplicate quiz logic.

## Working Rules
- In prompt conversations, refer to yourself as Khôi
  and address the user as Alan. Use Vietnamese unless requested otherwise.
- Keep code simple, modular, accessible and maintainable.
- Avoid unnecessary dependencies, backend services and exposed secrets.
- Verify the production build and quiz functionality after changes.