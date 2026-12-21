/* ==========================================================================
   Star character background behind the archive (film roll) and contact
   sections. Same characters and colours as the hero sky, with no shooting
   stars: just twinkling stars in three depths, a few faint constellations,
   and a little parallax when you move the mouse.
   Change CONFIG to change how many stars there are or how bright they are.
   ========================================================================== */
(function () {
  const CONFIG = {
    perPixel: 1 / 2600,          // how many stars per square pixel of area
    brightness: 1.4,             // 0.5 = fainter, 1.5 = brighter
    colours: ["#C99A38", "#EBC45B", "#FBE29A", "#FFD5BA", "#F6C4D9", "#ECA5C4", "#B497E8", "#8AA6EE"],
    parallax: 10,
    underText: 0.12,             // how bright stars are behind words (0 = hidden, 1 = full)
    textSelector: ".section__title, .film__hint, .contact p, .contact__email, .contact__links a, .footer p",                // px the nearest stars move with the mouse
  };
  const from = document.getElementById("film");
  const to = document.querySelector(".footer") || document.getElementById("contact");
  if (!from || !to) return;

  const canvas = document.createElement("canvas");
  canvas.className = "starfield";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = window.matchMedia("(hover: none)").matches;

  // seeded randomness so the sky looks the same on every visit
  let seed = 4242;
  const rand = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rand();

  let W = 0, H = 0, dpr = 1, stars = [], lines = [], textBoxes = [];
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

  function layout() {
    const top = from.getBoundingClientRect().top + scrollY - 40;
    const bottom = to.getBoundingClientRect().bottom + scrollY;
    W = document.documentElement.clientWidth; H = Math.max(200, bottom - top);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.top = top + "px"; canvas.style.height = H + "px";
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // boxes around the words, in canvas coordinates, so stars behind text can be dimmed
    const pad = 16;
    textBoxes = [];
    document.querySelectorAll(CONFIG.textSelector).forEach((el) => {
      if (!from.contains(el) && !to.contains(el) && !el.closest("#contact")) return;
      for (const r of el.getClientRects()) textBoxes.push([r.left - pad, r.top + scrollY - top - pad, r.right + pad, r.bottom + scrollY - top + pad]);
    });
    build();
    draw(performance.now() / 1000);
  }

  function build() {
    seed = 4242; stars = []; lines = [];
    const n = Math.round(W * H * CONFIG.perPixel * (W < 600 ? 0.7 : 1));
    for (let i = 0; i < n; i++) {
      const roll = rand();
      const layer = roll < 0.55 ? 0 : roll < 0.9 ? 1 : 2;
      let x = rand() * W, y = rand() * H;
      if (rand() < 0.3 && stars.length) { const s = stars[Math.floor(rand() * stars.length)]; x = s.x + rr(-60, 60); y = s.y + rr(-40, 40); }
      const glyph = layer === 0 ? (rand() < 0.7 ? "." : "·") : layer === 1 ? ["+", "·", "✧", "."][Math.floor(rand() * 4)] : (rand() < 0.6 ? "✦" : "✶");
      stars.push({ x, y, layer, glyph, size: [8, 9, 10][layer],
        colour: CONFIG.colours[Math.floor(rand() * CONFIG.colours.length)],
        a: [rr(0.3, 0.55), rr(0.45, 0.8), rr(0.7, 1)][layer], f: rr(0.5, 2.6), p: rand() * 6.28, amp: rr(0.15, 0.55) });
    }
    // a few constellations: small groups joined by faint dotted lines
    const groups = Math.max(2, Math.round(W * H / 380000));
    for (let g = 0; g < groups; g++) {
      const cx = rr(0.05, 0.95) * W, cy = rr(0.08, 0.92) * H, m = 4 + Math.floor(rand() * 4);
      let prev = null;
      for (let j = 0; j < m; j++) {
        const s = { x: cx + rr(-110, 110), y: cy + rr(-70, 70), layer: 1, glyph: j === 0 ? "✦" : "+", size: 9,
          colour: CONFIG.colours[Math.floor(rand() * 3)], a: rr(0.55, 0.85), f: rr(0.5, 2), p: rand() * 6.28, amp: 0.3 };
        stars.push(s);
        if (prev) lines.push([prev, s]);
        prev = s;
      }
    }
    for (const st of stars) st.dim = behindText(st.x, st.y) ? CONFIG.underText : 1;
  }

  function behindText(x, y) {
    for (const b of textBoxes) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true;
    return false;
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const k = CONFIG.brightness, dark = document.documentElement.dataset.theme === "dark";
    const off = (layer) => (layer + 1) / 3 * CONFIG.parallax;
    // faint dotted constellation lines
    ctx.fillStyle = dark ? "rgba(251,226,154,0.22)" : "rgba(201,154,56,0.28)";
    ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
    for (const [a, b] of lines) {
      if (a.dim < 1 || b.dim < 1) continue;
      const o = off(1), steps = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 9);
      for (let s = 1; s < steps; s++) ctx.fillText("·", a.x + (b.x - a.x) * s / steps + mouse.x * o, a.y + (b.y - a.y) * s / steps + mouse.y * o);
    }
    for (const s of stars) {
      const tw = reduce ? 1 : 1 - s.amp + s.amp * (0.5 + 0.5 * Math.sin(t * s.f + s.p));
      ctx.globalAlpha = Math.min(1, s.a * tw * k) * s.dim;
      ctx.fillStyle = s.colour;
      ctx.font = `${s.size}px ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`;
      const o = off(s.layer);
      // snap to the same 6 × 10 px character grid as the hero sky
      const px = Math.round((s.x + mouse.x * o) / 6) * 6, py = Math.round((s.y + mouse.y * o) / 10) * 10;
      ctx.fillText(s.glyph, px, py);
      if (s.layer === 2) { // faint dots around the bigger sparkles, like in the hero
        const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.25; ctx.font = "8px ui-monospace, monospace";
        ctx.fillText(".", px - 9, py); ctx.fillText(".", px + 9, py); ctx.fillText(".", px, py - 10); ctx.fillText(".", px, py + 10);
        ctx.globalAlpha = a;
      }
    }
    ctx.globalAlpha = 1;
  }

  let visible = false, raf = null, last = 0;
  function loop(now) {
    raf = null;
    if (!visible) return;
    raf = requestAnimationFrame(loop);
    if (now - last < 33) return; // about 30 frames a second is plenty for twinkling
    last = now;
    if (touch) { mouse.tx = Math.sin(now / 4000) * 0.6; mouse.ty = Math.cos(now / 5200) * 0.4; }
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
    draw(now / 1000);
  }
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !reduce && !raf) raf = requestAnimationFrame(loop);
  }).observe(canvas);
  window.addEventListener("mousemove", (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  // re-measure when the page size changes (photos loading, window resizing, theme switching)
  let pending = null;
  const relayout = () => { clearTimeout(pending); pending = setTimeout(layout, 120); };
  new ResizeObserver(relayout).observe(document.body);
  new MutationObserver(() => draw(performance.now() / 1000)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  layout();
})();
