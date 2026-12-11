import { getCollection, type CollectionEntry } from "astro:content";

export type Lesson = CollectionEntry<"lessons">;

export const SITE_TITLE = "Study with Alan";
export const PAGE_SIZE = 10;

/** Add the site base path (e.g. /study_with_alan) to an internal path like "/lessons/". */
export function url(path = "/"): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** "LLM Basics" -> "llm-basics"; also removes Vietnamese diacritics ("Tiếng Việt" -> "tieng-viet"). */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const lessonUrl = (lesson: Lesson) => url(`/lessons/${lesson.id}/`);
export const tagUrl = (tag: string) => url(`/tags/${slugify(tag)}/`);
export const formatDate = (date: Date) => date.toISOString().slice(0, 10);
export const lessonLabel = (lesson: Lesson) => `${lesson.data.topic} - ${lesson.data.num}`;

/** All lessons, newest first (same date: higher number first). */
export async function getLessons(): Promise<Lesson[]> {
  const all = await getCollection("lessons");
  return all.sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || b.data.num - a.data.num,
  );
}

/** Lessons of one topic in learning order (1, 2, 3, ...). */
export async function getTopicLessons(topic: string): Promise<Lesson[]> {
  const all = await getCollection("lessons", (l) => l.data.topic === topic);
  return all.sort((a, b) => a.data.num - b.data.num);
}

/** Every tag with its lessons, sorted by name. */
export async function getTags(): Promise<{ name: string; slug: string; lessons: Lesson[] }[]> {
  const map = new Map<string, Lesson[]>();
  for (const lesson of await getLessons()) {
    for (const tag of lesson.data.tags) map.set(tag, [...(map.get(tag) ?? []), lesson]);
  }
  return [...map]
    .map(([name, lessons]) => ({ name, slug: slugify(name), lessons }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export interface TocItem {
  id: string;
  text: string;
}

/**
 * Table of contents: the numbered sections of a lesson ("1. ...", "2. ...").
 * Works for HTML sections (<section class="chapter" id="..."><h2>1. ...</h2>)
 * and for Markdown headings ("## 1. ...").
 */
export function buildToc(body: string, headings: { depth: number; slug: string; text: string }[]): TocItem[] {
  const fromHtml = [
    ...body.matchAll(/<section class="chapter" id="([^"]+)">\s*<h2>\s*\d+\.\s*([\s\S]*?)<\/h2>/g),
  ].map((m) => ({ id: m[1], text: m[2].replace(/<[^>]+>/g, "").trim() }));
  if (fromHtml.length) return fromHtml;
  return headings
    .filter((h) => h.depth === 2 && /^\d+\.\s/.test(h.text))
    .map((h) => ({ id: h.slug, text: h.text.replace(/^\d+\.\s*/, "") }));
}
