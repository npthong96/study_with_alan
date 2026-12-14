# Personal Learning Blog

Build a static-first personal learning blog with daily lessons
and support for future dynamic features.

## Mission
The mission of this site is to **learn to build AI agents in practice,
as fast as possible**. It is not a full course in LLM theory.
- Practice first: every lesson should help the reader build or run
  something real. Prefer working code, real outputs and exercises
  over long explanations.
- Teach only the theory needed to use a tool well or to avoid a
  common mistake. Skip the rest, or keep it to a short note.
- Keep lessons short and focused.
- Every section must be sorted as "Must know" or "Nice to read", with
  `data-level="must"` or `data-level="nice"` on its
  `<section class="chapter">`. Must know = needed to build and run
  agents; Nice to read = optional depth the reader can skip.
  "Key takeaways" is always `must`.
- When choosing what to write or keep, ask: "Does this get the reader
  closer to building a working agent?" If not, cut it or shorten it.

## Stack
- Astro, TypeScript, Tailwind CSS, Markdown/MDX.
- GitHub Pages and GitHub Actions for deployment.
- Pagefind for search; Supabase only when dynamic data is needed.

## Design
- Prefer SVG, Mermaid and CSS figures over online JPG images.
- No interactive labs or simulations (sliders, calculators, playgrounds
  and the scripts that run them). Folded hint and solution boxes are fine.

## Content
- Write all posts in Simple English.
- Include a title, date, topic, learning objectives, explanation,
  examples, key takeaways.
- Every lesson must include a quiz with 3–5 questions and answer explanations.

## Quiz
- Create a shared JavaScript module at `src/lib/quiz.js`
  and a reusable `Quiz.astro` component.
- Support answer selection, scoring, feedback and retry.
- Each lesson supplies only its question data; never duplicate quiz logic.

## Code Examples
- Call models with the OpenAI API (`from openai import OpenAI`), pointed
  at the local Ollama server:
  `OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")`.
- Do not use the `ollama` Python library or Ollama's native `/api/...`
  calls in examples. If something cannot be done through the OpenAI API
  (e.g. the window size `num_ctx`, GPU memory), use an Ollama CLI step
  (Modelfile, `ollama ps`) and say why on the page.
- How to do the common cases through the OpenAI API:
  - Token counts: `r.usage.prompt_tokens`, `r.usage.completion_tokens`,
    `r.usage.total_tokens`; stop reason: `r.choices[0].finish_reason`.
  - Window size: the API cannot set `num_ctx`, so create named model
    copies with a Modelfile (`FROM qwen2.5:1.5b` + `PARAMETER num_ctx N`,
    named `qwen-ctxN`) and pass that name as `model`.
  - Speed: stream with `stream_options={"include_usage": True}`; time
    to the first chunk ≈ prefill, the rest is decode.
  - Cache reuse: `r.usage.prompt_tokens_details.cached_tokens`.
  - Memory, GPU/CPU, window in use: the `ollama ps` command.
- Use `transformers` only when the lesson needs the model's internals
  (logits, custom sampling, KV cache tensors), and say why on the page.
- Never use an API, parameter or library in an example before it has
  been introduced. Introduce it first, in an earlier lesson on the AI
  agent path or earlier on the same page: what it does, the short theory
  behind it, and its key fields. If an earlier lesson introduced it,
  name that lesson ("see LLM Basics - 6"). Never point forward to a
  later lesson as the only explanation.
- In the exercise section of every page ("Try it yourself", practice
  tasks, big exercises), start with a short **"Useful APIs"** recall:
  the functions, parameters and response fields the exercises need,
  each with a one-line reminder of what it does and where it was
  introduced (for example: `max_tokens`: the longest answer, in tokens
  (LLM Basics - 6)). Use only APIs already introduced (see the rule
  above). Give extra hints per exercise in folded hint boxes.
- Do not run the examples on Alan's computer (no Ollama calls, no model
  downloads, no scripts) unless Alan asks for it.
- Instead, show a realistic **example output** under each code block,
  and say on the page that it is an example: "Example output; yours will
  differ. Run the code and compare." Encourage the reader to run every
  example themselves.
- Example outputs must match the code: same print format, numbers that
  are plausible and consistent with the text around them.

## Working Rules
- In prompt conversations, refer to yourself as Khoi
  and address the user as Alan.
- Keep code simple, modular, accessible and maintainable.
- Avoid unnecessary dependencies, backend services and exposed secrets.
- Verify the production build and quiz functionality after changes.