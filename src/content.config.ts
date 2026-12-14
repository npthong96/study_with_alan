import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// One Markdown file per lesson in src/content/lessons/.
// The file name (without .md) becomes the URL: /lessons/<file-name>/
const quizQuestion = z.object({
  question: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().min(0), // index of the correct option
  explanation: z.string(),
});

const lessons = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/lessons" }),
  schema: z
    .object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      topic: z.string(), // main topic; used for numbering, e.g. "LLM Basics - 4"
      num: z.number().int().positive(), // number inside the topic
      // lesson = normal page with a quiz; practice = small exercise after a lesson group;
      // project = big exercise after a part. Practice/project pages use the same num as the
      // last lesson before them and come right after it.
      // guide = setup page (e.g. API keys, Ollama), listed with the practices.
      kind: z.enum(["lesson", "practice", "project", "guide"]).default("lesson"),
      label: z.string().optional(), // shown instead of "Topic - num", e.g. "Practice - Lesson 3"
      optional: z.boolean().default(false), // a page the reader can skip (deep theory); marked on the AI agent path
      tags: z.array(z.string()).min(1), // used for /tags/ pages; add more any time
      readingTime: z.number().int().positive().default(15),
      intro: z.string(), // first paragraph (HTML allowed)
      objectives: z.array(z.string()).default([]),
      quiz: z.array(quizQuestion).max(5).default([]), // every lesson needs 3–5 questions
      // No references field: pages never include a references list (Alan's rule).
    })
    .refine((d) => d.kind !== "lesson" || d.quiz.length >= 3, {
      message: "Every lesson needs a quiz with 3–5 questions.",
    })
    .refine((d) => d.quiz.every((q) => q.answer < q.options.length), {
      message: "A quiz answer index is larger than its number of options.",
    }),
});

export const collections = { lessons };
