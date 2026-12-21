/* ==========================================================================
   A little scattered cluster of star characters at the top right of each
   section title. Colours come from css/style.css ("Section title colours"):
   "t" = the title's own colour, "a" = that section's accent colour.
   Clusters go in page order: about, experience, projects, archive, contact.
   Each star is [character, size, x, y, rotation, colour]
   (size, x and y are fractions of the title's font size).
   Delete this file's <script> line in index.html to remove them all.
   ========================================================================== */
(function () {
  const CLUSTERS = [
    [["✦", 0.44, 0.02, 0.0, 0, "t"], ["⋆", 0.26, 0.5, -0.22, 12, "a"], ["˚", 0.3, 0.44, 0.26, 0, "a"], ["✧", 0.22, 0.8, 0.06, -10, "t"], ["｡", 0.22, 0.2, 0.46, 0, "a"]],
    [["✧", 0.4, 0.0, 0.06, 0, "t"], ["✦", 0.24, 0.42, -0.24, 15, "a"], ["·", 0.36, 0.4, 0.28, 0, "a"], ["⋆", 0.24, 0.72, 0.14, 0, "t"], ["ﾟ", 0.24, 0.2, -0.26, 0, "a"]],
    [["✶", 0.38, 0.04, -0.02, 10, "t"], ["✧", 0.22, 0.48, -0.26, -12, "a"], ["⋆", 0.26, 0.5, 0.22, 0, "t"], ["·", 0.3, 0.82, -0.02, 0, "a"], ["˚", 0.24, 0.16, 0.42, 0, "a"]],
    [["☆", 0.34, 0.0, 0.04, -8, "t"], ["✦", 0.2, 0.42, -0.22, 0, "a"], ["₊", 0.3, 0.5, 0.22, 0, "a"], ["✧", 0.26, 0.76, -0.04, 14, "t"], ["˚", 0.22, 0.98, -0.3, 0, "a"]],
    [["✦", 0.36, 0.0, 0.02, 12, "t"], ["⋆", 0.3, 0.4, -0.24, 0, "a"], ["✧", 0.2, 0.46, 0.26, -10, "t"], ["｡", 0.24, 0.72, 0.02, 0, "a"], ["ﾟ", 0.22, 0.84, -0.28, 0, "a"]],
  ];
  document.querySelectorAll(".section__title").forEach((title, n) => {
    const box = document.createElement("span");
    box.className = "title-stars";
    box.setAttribute("aria-hidden", "true");
    CLUSTERS[n % CLUSTERS.length].forEach(([ch, size, x, y, rot, c]) => {
      const s = document.createElement("span");
      s.textContent = ch;
      s.className = c === "t" ? "t" : "a";
      // offsets are in title-size em, so divide by this character's own size
      s.style.cssText = `font-size:${size}em;left:${x / size}em;top:${y / size}em;transform:rotate(${rot}deg)`;
      box.append(s);
    });
    title.append(box);
  });
})();
