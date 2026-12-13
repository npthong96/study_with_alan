// Shared page behavior: light/dark theme button and footer year.
(function () {
  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");

  function setTheme(dark) {
    if (dark) root.dataset.theme = "dark";
    else delete root.dataset.theme;
    if (button) {
      button.textContent = dark ? "Light mode" : "Dark mode";
      button.setAttribute("aria-pressed", String(dark));
    }
  }

  // The default is the light theme; dark only when the reader picks it.
  setTheme(localStorage.getItem("theme") === "dark");

  if (button) {
    button.addEventListener("click", () => {
      const dark = root.dataset.theme !== "dark";
      setTheme(dark);
      localStorage.setItem("theme", dark ? "dark" : "light");
    });
  }

  // A Copy button in the header of each code block (blocks are built by src/lib/rehype-code.mjs).
  document.querySelectorAll(".code-block:not(.is-output)").forEach((block) => {
    const head = block.querySelector(".code-head");
    const code = block.querySelector("pre code");
    if (!head || !code || !navigator.clipboard) return;
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "code-copy";
    copy.textContent = "Copy";
    copy.setAttribute("aria-label", `Copy ${head.textContent.trim()} code`);
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        copy.textContent = "Copied!";
      } catch {
        copy.textContent = "Copy failed";
      }
      setTimeout(() => (copy.textContent = "Copy"), 1500);
    });
    head.append(copy);
  });

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
