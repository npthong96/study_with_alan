# Personal Learning Blog

Build a static-first personal learning blog with daily lessons
and support for future dynamic features.

## Stack
- Astro, TypeScript, Tailwind CSS, Markdown/MDX.
- GitHub Pages and GitHub Actions for deployment.
- Pagefind for search; Supabase only when dynamic data is needed.

## Design
- Prefer SVG, Mermaid, CSS and simulations over online JPG images.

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
- Show real outputs: run every code block exactly as written on the page,
  in order, and paste the real output. Rerun after an Ollama upgrade.

## Working Rules
- In prompt conversations, refer to yourself as Khoi
  and address the user as Alan.
- Keep code simple, modular, accessible and maintainable.
- Avoid unnecessary dependencies, backend services and exposed secrets.
- Verify the production build and quiz functionality after changes.