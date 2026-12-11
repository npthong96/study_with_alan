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

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
