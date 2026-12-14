// @ts-check
import { defineConfig } from "astro/config";
import { rehypeCodeBlocks } from "./src/lib/code-blocks.mjs";

// Published on GitHub Pages at https://npthong96.github.io/study_with_alan/
export default defineConfig({
  site: "https://npthong96.github.io",
  base: "/study_with_alan",
  trailingSlash: "ignore",
  // Syntax colors and a "Python" / "Terminal" header for lesson code blocks (build time, Shiki).
  // Astro 5 uses rehypePlugins. On Astro 7+ you can switch back to the Sätteri processor:
  //   import { satteri } from "@astrojs/markdown-satteri";
  //   import { codeBlocks } from "./src/lib/code-blocks.mjs";
  //   markdown: { processor: satteri({ hastPlugins: [codeBlocks] }) },
  markdown: { rehypePlugins: [rehypeCodeBlocks] },
});
