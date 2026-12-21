/* ==========================================================================
   Light / dark switch. The choice is remembered in this browser.
   (The first pick happens in a tiny script in <head> so the page never flashes.)
   ========================================================================== */
(function () {
  const root = document.documentElement;
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const label = btn.querySelector(".theme__label");

  function sync() {
    const dark = root.getAttribute("data-theme") === "dark";
    label.textContent = dark ? "Light" : "Dark";
    btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#100f0e" : "#ffffff";
  }

  btn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("naomi-theme-v2", next); } catch (e) {}
    sync();
  });

  // If the page is shown inside something that sets the theme for us, follow it
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  sync();
})();
