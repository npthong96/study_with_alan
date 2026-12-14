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
export const lessonLabel = (lesson: Lesson) =>
  lesson.data.label ?? `${lesson.data.topic} - ${lesson.data.num}`;

// Learning order for pages with the same num: guide, lesson, then its practice, then the part's project.
const KIND_ORDER = { guide: 0, lesson: 1, practice: 2, project: 3 } as const;
const learningOrder = (a: Lesson, b: Lesson) =>
  a.data.num - b.data.num || KIND_ORDER[a.data.kind] - KIND_ORDER[b.data.kind];

export type Kind = Lesson["data"]["kind"];

/** All pages (or only one kind), newest first (same date: later in learning order first). */
export async function getLessons(kind?: Kind): Promise<Lesson[]> {
  const all = await getCollection("lessons", (l) => !kind || l.data.kind === kind);
  return all.sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || learningOrder(b, a),
  );
}

/** Lessons of one topic in learning order (1, 2, 3, ...). */
export async function getTopicLessons(topic: string): Promise<Lesson[]> {
  const all = await getCollection("lessons", (l) => l.data.topic === topic);
  return all.sort(learningOrder);
}

/** All pages of some kinds (e.g. guides and practices), grouped by topic, each group in learning order. */
export async function getKindByTopic(kinds: Kind[]): Promise<{ topic: string; lessons: Lesson[] }[]> {
  const map = new Map<string, Lesson[]>();
  for (const l of (await getCollection("lessons", (l) => kinds.includes(l.data.kind))).sort(learningOrder)) {
    map.set(l.data.topic, [...(map.get(l.data.topic) ?? []), l]);
  }
  return [...map].map(([topic, lessons]) => ({ topic, lessons }));
}

// Topic order for the AI agent path. Topics not listed here come last, by name.
const PATH_TOPICS = ["LLM Basics", "LLM in Practice"];
// Setup guides are mixed into the path: each one comes right after the page named here,
// so theory and hands-on work take turns. A guide not listed here goes at the start.
const PATH_GUIDE_AFTER: Record<string, string> = {
  "setup-openai-api": "decoder-only-transformers", // first real API call early
  "setup-ollama": "context-window-kv-cache", // the guide fixes Ollama's context length
};
const topicRank = (topic: string) => {
  const i = PATH_TOPICS.indexOf(topic);
  return i === -1 ? PATH_TOPICS.length : i;
};

/** Every page in one study order: topics in PATH_TOPICS order, setup guides mixed in. */
export async function getPath(): Promise<Lesson[]> {
  const all = await getCollection("lessons");
  const guides = all.filter((l) => l.data.kind === "guide").sort(learningOrder);
  const main = all
    .filter((l) => l.data.kind !== "guide")
    .sort((a, b) => topicRank(a.data.topic) - topicRank(b.data.topic) || a.data.topic.localeCompare(b.data.topic) || learningOrder(a, b));
  const path = guides.filter((g) => !main.some((l) => l.id === PATH_GUIDE_AFTER[g.id]));
  for (const l of main) path.push(l, ...guides.filter((g) => PATH_GUIDE_AFTER[g.id] === l.id));
  return path;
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

/** How important a lesson section is. Set it with data-level="must" | "nice" on the section. */
export type Level = "must" | "nice";
export const LEVEL_LABEL: Record<Level, string> = { must: "Must know", nice: "Nice to read" };

export interface TocItem {
  id: string;
  text: string;
  level?: Level;
}

/**
 * Table of contents: the numbered sections of a lesson ("1. ...", "2. ...").
 * Works for HTML sections (<section class="chapter" id="..." data-level="must"><h2>1. ...</h2>;
 * data-level is optional) and for Markdown headings ("## 1. ...").
 */
export function buildToc(body: string, headings: { depth: number; slug: string; text: string }[]): TocItem[] {
  const fromHtml = [
    ...body.matchAll(
      /<section class="chapter" id="([^"]+)"(?:\s+data-level="(must|nice)")?>\s*<h2>\s*\d+\.\s*([\s\S]*?)<\/h2>/g,
    ),
  ].map((m) => ({ id: m[1], level: m[2] as Level | undefined, text: m[3].replace(/<[^>]+>/g, "").trim() }));
  if (fromHtml.length) return fromHtml;
  return headings
    .filter((h) => h.depth === 2 && /^\d+\.\s/.test(h.text))
    .map((h) => ({ id: h.slug, text: h.text.replace(/^\d+\.\s*/, "") }));
}
