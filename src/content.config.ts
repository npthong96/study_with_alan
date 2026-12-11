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
      tags: z.array(z.string()).min(1), // used for /tags/ pages; add more any time
      readingTime: z.number().int().positive().default(15),
      intro: z.string(), // first paragraph (HTML allowed)
      objectives: z.array(z.string()).default([]),
      quiz: z.array(quizQuestion).min(3).max(5), // every lesson needs 3–5 questions
      references: z.array(z.string()).default([]), // HTML allowed
    })
    .refine((d) => d.quiz.every((q) => q.answer < q.options.length), {
      message: "A quiz answer index is larger than its number of options.",
    }),
});

export const collections = { lessons };
