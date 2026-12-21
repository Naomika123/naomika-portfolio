/* ==========================================================================
   Little still ASCII stars next to each section title, in the same
   gold → pink colours as the shooting stars in the hero.
   To remove one, delete the section__title class from that heading
   (or delete this file's <script> line in index.html to remove them all).
   ========================================================================== */
(function () {
  // Two shapes, used in turn. Spaces are empty.
  const SHAPES = [
    [
      "      .      ",
      "      :      ",
      "      +   ·  ",
      "     .*.     ",
      "    :x#x:    ",
      ".:-+*#@#*+-:.",
      "    :x#x:    ",
      "     '*'     ",
      "  ✦   +      ",
      "      :      ",
      "      .      ",
    ],
    [
      "  ·      .   ",
      "     .       ",
      " .   :    ✧  ",
      "   . * .     ",
      "  -=x#x=-    ",
      ".:+*%@%*+:.  ",
      "  -=x#x=-    ",
      "   ' * '     ",
      "     :       ",
      "     .     · ",
    ],
  ];
  // champagne gold → golden → peach → blush → rose
  const STOPS = [[201, 154, 56], [235, 196, 91], [255, 213, 186], [246, 196, 217], [236, 165, 196]];
  const colour = (t) => {
    const x = Math.min(0.999, Math.max(0, t)) * (STOPS.length - 1);
    const i = Math.floor(x), f = x - i, a = STOPS[i], b = STOPS[i + 1];
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
  };

  document.querySelectorAll(".section__title").forEach((title, n) => {
    const shape = SHAPES[n % SHAPES.length];
    // the densest character marks the centre
    let cy = 0, cx = 0;
    shape.forEach((row, y) => { const x = row.indexOf("@"); if (x > -1) { cy = y; cx = x; } });
    const maxR = Math.hypot(shape[0].length / 2, shape.length);
    const pre = document.createElement("span");
    pre.className = "ascii-star";
    pre.setAttribute("aria-hidden", "true");
    shape.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === " ") { pre.append(" "); return; }
        const s = document.createElement("span");
        s.textContent = ch;
        s.style.color = colour(Math.hypot((x - cx) * 0.6, y - cy) / (maxR * 0.55));
        pre.append(s);
      });
      pre.append("\n");
    });
    title.append(pre);
  });
})();
