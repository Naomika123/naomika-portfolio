/* ==========================================================================
   A little arrangement of star characters next to each section title.
   Each title has its own colour (set in css/style.css under "Section title
   colours"). The big stars take the title's colour and the small bits
   take an accent colour, so every title looks a little different.
   Change ARRANGEMENTS to change the characters. They go in page order:
   about, experience, projects, archive, contact.
   Delete this file's <script> line in index.html to remove them all.
   ========================================================================== */
(function () {
  const ARRANGEMENTS = [
    "⋆｡˚ ✦ ˚｡⋆",
    "✧･ﾟ: ✦ :ﾟ･✧",
    "· ✦ · ✧ · ⋆ ·",
    "˚₊‧ ✶ ‧₊˚ ✧",
    "✦ ⋆ ｡ﾟ☆ﾟ｡ ⋆",
  ];
  const BIG = "✦✧✶☆";
  document.querySelectorAll(".section__title").forEach((title, n) => {
    const box = document.createElement("span");
    box.className = "title-stars";
    box.setAttribute("aria-hidden", "true");
    for (const ch of ARRANGEMENTS[n % ARRANGEMENTS.length]) {
      const s = document.createElement("span");
      s.textContent = ch;
      if (BIG.includes(ch)) s.className = "big";
      box.append(s);
    }
    title.append(box);
  });
})();
