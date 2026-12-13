// @ts-check
import { defineConfig } from "astro/config";
import { satteri } from "@astrojs/markdown-satteri";
import { codeBlocks } from "./src/lib/code-blocks.mjs";

// Published on GitHub Pages at https://npthong96.github.io/study_with_alan/
export default defineConfig({
  site: "https://npthong96.github.io",
  base: "/study_with_alan",
  trailingSlash: "ignore",
  // Syntax colors and a "Python" / "Terminal" header for lesson code blocks (build time, Shiki).
  markdown: { processor: satteri({ hastPlugins: [codeBlocks] }) },
});
