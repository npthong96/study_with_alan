// Markdown (Sätteri) plugin: decorates lesson code blocks at build time.
// Written in a lesson:  <pre class="output" data-lang="python"><code>...</code></pre>
// Becomes: <figure class="code-block is-code"> with a header ("Python", "Terminal", ...) and
// Shiki syntax colors for the light and dark themes. Colors need no JavaScript;
// src/scripts/site.js only adds the Copy button.
// data-lang values: python, bash, shellsession, json, ini, dockerfile, text (program output).
import { createHighlighter } from "shiki";

const LABELS = {
  python: "Python",
  bash: "Terminal",
  shellsession: "Terminal",
  json: "JSON",
  ini: "Config file",
  dockerfile: "Modelfile",
  text: "Output",
};
const TERMINAL = new Set(["bash", "shellsession"]);
const LANGS = Object.keys(LABELS).filter((l) => l !== "text");

let highlighter;
const loadHighlighter = async () =>
  (highlighter ??= await createHighlighter({ themes: ["github-light", "github-dark"], langs: LANGS }));

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unescapeHtml = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

/** The decorated HTML for one block. `code` is plain text. */
function renderBlock(lang, code) {
  code = code.replace(/\n+$/, "");
  const known = lang in LABELS;
  const type = TERMINAL.has(lang) ? "terminal" : lang === "text" || !known ? "output" : "code";
  let pre;
  if (type === "output") {
    pre = `<pre class="output" tabindex="0"><code>${escapeHtml(code)}</code></pre>`;
  } else {
    pre = highlighter.codeToHtml(code, {
      lang,
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false, // colors come from CSS variables, so dark mode works
    });
    // Drop Shiki's inline background style; the site CSS styles the block.
    pre = pre.replace(/^<pre class="shiki[^"]*"[^>]*>/, '<pre class="output shiki" tabindex="0">');
  }
  // No blank lines in the output: keep it one block of HTML.
  return (
    `<figure class="code-block is-${type}" data-lang="${lang}">` +
    `<div class="code-head"><span class="code-label">${LABELS[lang] ?? lang}</span></div>${pre}</figure>`
  );
}

const PRE_RE = /<pre class="output" data-lang="([\w-]+)">([\s\S]*?)<\/pre>/g;
/** Plain text of a block's inner HTML. The empty <span></span> used for blank lines gives "". */
const htmlToText = (inner) => unescapeHtml(inner.replace(/<[^>]+>/g, ""));

const classList = (node) => {
  const c = node.properties?.className;
  return Array.isArray(c) ? c : typeof c === "string" ? c.split(/\s+/) : [];
};

export const codeBlocks = {
  name: "code-blocks",
  before: loadHighlighter,
  // Case 1: the lesson HTML was parsed into elements.
  element: {
    filter: ["pre"],
    visit(node, ctx) {
      const lang = node.properties?.dataLang;
      if (!lang || !classList(node).includes("output")) return;
      ctx.replaceNode(node, { type: "raw", value: renderBlock(String(lang), ctx.textContent(node)) });
    },
  },
  // Case 2: the lesson HTML was kept as raw HTML.
  raw(node, ctx) {
    if (!node.value.includes('<pre class="output" data-lang=')) return;
    const value = node.value.replace(PRE_RE, (_, lang, inner) => renderBlock(lang, htmlToText(inner)));
    ctx.replaceNode(node, { type: "raw", value });
  },
};

// Same decoration as a rehype plugin, for Astro 5 (markdown.rehypePlugins).
// Astro 5 ignores `markdown.processor`, so the Sätteri plugin above only runs on Astro 7+.
const textOf = (node) =>
  node.type === "text" ? node.value : (node.children ?? []).map(textOf).join("");

export function rehypeCodeBlocks() {
  return async (tree) => {
    await loadHighlighter();
    const walk = (node) => {
      if (!node.children) return;
      node.children = node.children.map((child) => {
        // Lesson HTML kept as raw HTML (the usual case).
        if (child.type === "raw" && child.value.includes('<pre class="output" data-lang=')) {
          const value = child.value.replace(PRE_RE, (_, lang, inner) => renderBlock(lang, htmlToText(inner)));
          return { type: "raw", value };
        }
        // Lesson HTML parsed into elements.
        if (child.type === "element" && child.tagName === "pre" && child.properties?.dataLang && classList(child).includes("output")) {
          return { type: "raw", value: renderBlock(String(child.properties.dataLang), textOf(child)) };
        }
        walk(child);
        return child;
      });
    };
    walk(tree);
  };
}
