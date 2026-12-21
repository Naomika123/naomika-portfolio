/* ==========================================================================
   A small cluster of star characters next to each section title,
   in the same gold → pink colours as the shooting stars in the hero.
   Change the CLUSTERS list to change the characters or colours.
   Delete this file's <script> line in index.html to remove them all.
   ========================================================================== */
(function () {
  // [character, colour, size (em of the title), x offset (em), y offset (em)]
  const CLUSTERS = [
    [["✦", "#C99A38", 0.4, 0, 0.02], ["✧", "#ECA5C4", 0.24, 0.5, -0.14], ["·", "#EBC45B", 0.34, 0.36, 0.36]],
    [["✦", "#C99A38", 0.36, 0, 0.06], ["⋆", "#ECA5C4", 0.32, 0.44, 0.16], ["✧", "#EBC45B", 0.2, 0.3, -0.26]],
  ];
  document.querySelectorAll(".section__title").forEach((title, n) => {
    const box = document.createElement("span");
    box.className = "title-stars";
    box.setAttribute("aria-hidden", "true");
    CLUSTERS[n % CLUSTERS.length].forEach(([ch, colour, size, x, y]) => {
      const s = document.createElement("span");
      s.textContent = ch;
      // offsets are in title-size em, so divide by this character's own size
      s.style.cssText = `color:${colour};font-size:${size}em;left:${x / size}em;top:${y / size}em`;
      box.append(s);
    });
    title.append(box);
  });
})();
