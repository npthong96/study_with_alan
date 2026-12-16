import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// One Markdown file per lesson in src/content/lessons/.
// English readings are in the english/ subfolder, hiragana lessons in japanese_hira/.
// The file name (without folder and .md) becomes the URL: /lessons/<file-name>/
// So every file name must be unique, also across folders.
const quizQuestion = z.object({
  question: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().min(0), // index of the correct option
  explanation: z.string(),
});

const lessons = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: "./src/content/lessons",
    generateId: ({ entry }) => entry.split("/").pop()!.replace(/\.md$/, ""),
  }),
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
      // reading = English reading page, listed on /english/ and not part of the AI agent path.
      // japanese = Japanese lesson (hiragana_path.md), listed on /japanese/ and not part of the AI agent path.
      kind: z.enum(["lesson", "practice", "project", "guide", "reading", "japanese"]).default("lesson"),
      label: z.string().optional(), // shown instead of "Topic - num", e.g. "Practice - Lesson 3"
      optional: z.boolean().default(false), // a page the reader can skip (deep theory); marked on the AI agent path
      tags: z.array(z.string()).min(1), // used for /tags/ pages; add more any time
      readingTime: z.number().int().positive().default(15),
      intro: z.string(), // first paragraph (HTML allowed)
      objectives: z.array(z.string()).default([]),
      quiz: z.array(quizQuestion).max(5).default([]), // every lesson and reading needs 3–5 questions
      // Japanese lessons only: real words mixed with the characters in the practice.
      kanaWords: z.array(z.object({ ja: z.string(), romaji: z.string(), vi: z.string() })).default([]),
      // No references field: pages never include a references list (Alan's rule).
    })
    .refine((d) => !["lesson", "reading"].includes(d.kind) || d.quiz.length >= 3, {
      message: "Every lesson and reading needs a quiz with 3–5 questions.",
    })
    .refine((d) => d.quiz.every((q) => q.answer < q.options.length), {
      message: "A quiz answer index is larger than its number of options.",
    }),
});

export const collections = { lessons };
