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
const KIND_ORDER = { guide: 0, lesson: 1, practice: 2, project: 3, reading: 4, japanese: 5 } as const;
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
const PATH_TOPICS = ["LLM Basics", "LLM in Practice", "Agents"];
// Pages moved to another place on the path: each one comes right after the page named here.
// If that page does not exist yet, a setup guide goes at the start and any other page at the end.
// Setup guides not listed here also go at the start.
const PATH_AFTER: Record<string, string> = {
  "setup-openai-api": "decoder-only-transformers", // first real API call early
  "setup-ollama": "context-window-kv-cache", // the guide fixes Ollama's context length
  "project-part-a": "project-part-b", // model report card: do it on your inbox agent (Big exercise B)
};
const topicRank = (topic: string) => {
  const i = PATH_TOPICS.indexOf(topic);
  return i === -1 ? PATH_TOPICS.length : i;
};

/** Every AI agent page (no English or Japanese pages) in one study order: topics in PATH_TOPICS order, with the PATH_AFTER moves applied. */
export async function getPath(): Promise<Lesson[]> {
  const all = await getCollection("lessons", (l) => !["reading", "japanese"].includes(l.data.kind));
  const isGuide = (l: Lesson) => l.data.kind === "guide";
  const placed = (l: Lesson) => all.some((t) => t.id === PATH_AFTER[l.id]); // its target exists
  const moved = all.filter(placed).sort(learningOrder);
  const main = all
    .filter((l) => !placed(l) && !isGuide(l))
    .sort((a, b) => topicRank(a.data.topic) - topicRank(b.data.topic) || a.data.topic.localeCompare(b.data.topic) || learningOrder(a, b));
  const start = all.filter((l) => !placed(l) && isGuide(l)).sort(learningOrder);
  // A moved page whose target is not written yet goes at the end.
  const end = main.filter((l) => l.id in PATH_AFTER);
  const path = [...start];
  const addWithFollowers = (l: Lesson) => {
    path.push(l);
    for (const m of moved.filter((m) => PATH_AFTER[m.id] === l.id)) addWithFollowers(m);
  };
  for (const l of main.filter((l) => !(l.id in PATH_AFTER))) addWithFollowers(l);
  for (const l of end) addWithFollowers(l);
  return path;
}

// Parts and units of the study plan (llam_rag_agents.md). A unit holds the pages of one topic
// with num from..to. Pages without a unit (setup guides moved into the path) join the unit
// before them; big exercises (kind "project") are listed at the end of their part.
export interface UnitInfo { n: number; title: string; topic?: string; from?: number; to?: number }
export interface PartInfo { id: string; title: string; weeks: string; units: UnitInfo[]; projects?: string[] }
export const PARTS: PartInfo[] = [
  { id: "A", title: "LLM basics", weeks: "background", units: [
    { n: 1, title: "How an LLM is built", topic: "LLM Basics", from: 1, to: 4 },
    { n: 2, title: "How text is generated", topic: "LLM Basics", from: 5, to: 10 },
    { n: 3, title: "Models and how to run them", topic: "LLM Basics", from: 11, to: 15 },
  ] },
  { id: "B", title: "Your first agent", weeks: "weeks 1–5", projects: ["project-part-b", "project-part-a"], units: [
    { n: 4, title: "Prompt engineering", topic: "LLM in Practice", from: 1, to: 5 },
    { n: 5, title: "Structured output", topic: "LLM in Practice", from: 6, to: 10 },
    { n: 6, title: "Function calling / tool use", topic: "LLM in Practice", from: 11, to: 15 },
    { n: 7, title: "Your first agent", topic: "Agents", from: 1, to: 5 },
  ] },
  { id: "C", title: "Knowledge for your agent: RAG", weeks: "weeks 6–10", units: [
    { n: 8, title: "Embeddings and vector search" },
    { n: 9, title: "A basic RAG pipeline as an agent tool" },
    { n: 10, title: "Evaluating RAG" },
    { n: 11, title: "Advanced RAG" },
  ] },
  { id: "D", title: "Reliable, safe and deployed agents", weeks: "weeks 11–16", units: [
    { n: 12, title: "Context engineering and memory" },
    { n: 13, title: "Observing and evaluating agents" },
    { n: 14, title: "Frameworks, agent SDKs, MCP and multi-agent" },
    { n: 15, title: "Safe agents: sandboxes, permissions and prompt injection" },
    { n: 16, title: "Deploying agents" },
  ] },
  { id: "E", title: "Agents that see, and your final project", weeks: "weeks 17–20", units: [
    { n: 17, title: "Multimodal input" },
    { n: 18, title: "Turn a CV model into a tool" },
    { n: 19, title: "Final project: build, evaluate, present" },
  ] },
];

export interface PathUnit { unit: UnitInfo | null; lessons: Lesson[] }
export interface PathPart { part: PartInfo | null; units: PathUnit[]; projects: Lesson[] }

/** The path grouped by part and unit. Units without pages are kept (empty) so the page can show "coming soon". */
export async function getPathParts(): Promise<PathPart[]> {
  const path = await getPath();
  const unitOf = (l: Lesson) =>
    PARTS.flatMap((p) => p.units).find(
      (u) => u.topic === l.data.topic && l.data.num >= (u.from ?? 0) && l.data.num <= (u.to ?? -1),
    ) ?? null;
  const start: Lesson[] = []; // setup guides before the first unit
  const byUnit = new Map<number, Lesson[]>();
  const projects = new Map<string, Lesson>();
  let current: UnitInfo | null = null;
  for (const l of path) {
    if (l.data.kind === "project") { projects.set(l.id, l); continue; }
    const u = l.data.kind === "guide" ? current : unitOf(l) ?? current;
    if (u) current = u;
    if (!u) start.push(l);
    else byUnit.set(u.n, [...(byUnit.get(u.n) ?? []), l]);
  }
  const parts: PathPart[] = [];
  if (start.length) parts.push({ part: null, units: [{ unit: null, lessons: start }], projects: [] });
  for (const part of PARTS) {
    const listed = (part.projects ?? []).map((id) => projects.get(id)).filter((l): l is Lesson => !!l);
    listed.forEach((l) => projects.delete(l.id));
    parts.push({ part, units: part.units.map((unit) => ({ unit, lessons: byUnit.get(unit.n) ?? [] })), projects: listed });
  }
  // Big exercises not listed in PARTS go to the part of their topic's last unit.
  for (const l of projects.values()) {
    const p = parts.find((x) => x.part?.units.some((u) => u.topic === l.data.topic)) ?? parts[parts.length - 1];
    p.projects.push(l);
  }
  return parts;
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
