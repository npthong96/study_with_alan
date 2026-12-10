// Shared page behavior: theme toggle and mobile menu.
(function () {
  // Theme toggle (remembers choice)
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  // Default is the white (light) theme; dark only when the user picks it.
  if (saved === "dark") root.dataset.theme = "dark";
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    localStorage.setItem("theme", next);
  });

  // Mobile menu
  const menuBtn = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-nav");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });

  // Footer year
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
