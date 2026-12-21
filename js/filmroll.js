/* ==========================================================================
   Film roll — drag the strip sideways (with a little momentum),
   use arrow keys when it's focused, click a frame to open it as a print.
   ========================================================================== */
(function () {
  const strip = document.getElementById("strip");
  const track = document.getElementById("strip-track");
  const box = document.getElementById("lightbox");
  if (!strip || !track) return;

  const frames = Array.from(track.querySelectorAll(".frame"));
  const imgs = frames.map((f) => f.querySelector("img"));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- drag with momentum ---------- */
  let x = 0, v = 0, down = false, moved = 0, lastX = 0, lastT = 0, raf = null;
  const minX = () => Math.min(0, strip.clientWidth - track.scrollWidth);

  function render() { track.style.transform = `translate3d(${x}px,0,0)`; }

  function glide() {
    v *= 0.94;
    x += v;
    // soft rubber band at the ends
    if (x > 0) { x += (0 - x) * 0.2; v *= 0.5; }
    if (x < minX()) { x += (minX() - x) * 0.2; v *= 0.5; }
    render();
    if (Math.abs(v) > 0.2 || x > 0.5 || x < minX() - 0.5) raf = requestAnimationFrame(glide);
    else raf = null;
  }

  strip.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    down = true; moved = 0; lastX = e.clientX; lastT = performance.now(); v = 0;
    cancelAnimationFrame(raf);
    strip.setPointerCapture(e.pointerId);
    strip.classList.add("dragging");
  });
  strip.addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - lastX;
    const now = performance.now();
    moved += Math.abs(dx);
    // resist past the ends
    x += (x > 0 || x < minX()) ? dx * 0.35 : dx;
    v = dx / Math.max(1, now - lastT) * 16;
    lastX = e.clientX; lastT = now;
    render();
  });
  const up = (e) => {
    if (!down) return;
    down = false;
    strip.classList.remove("dragging");
    if (moved < 6) {
      // treat as a click on whichever frame is under the pointer
      const hit = frames.findIndex((f) => {
        const r = f.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (hit > -1) open(hit);
    }
    if (reduce) v = 0;
    raf = requestAnimationFrame(glide);
  };
  strip.addEventListener("pointerup", up);
  strip.addEventListener("pointercancel", up);

  // trackpads: sideways scroll moves the strip
  strip.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    x = Math.max(minX(), Math.min(0, x - e.deltaX));
    render();
  }, { passive: false });

  strip.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { v = -14; }
    else if (e.key === "ArrowLeft") { v = 14; }
    else if (e.key === "Enter") { open(0); return; }
    else return;
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(glide);
  });

  window.addEventListener("resize", () => { x = Math.max(minX(), Math.min(0, x)); render(); measure(); });

  /* ---------- motion curves ----------
     The strip floats in a gentle wave. Dragging or flinging it makes the wave
     bigger and pushes it along in the direction you move, and the photo
     pieces near the cursor lift up a little. */
  const WAVE = { idle: 7, perSpeed: 2.6, max: 46, length: 0.0062, lift: 14 };
  let centres = [], size = 1, amp = WAVE.idle, phase = 0, hoverX = null, lastV = 0, visible = false, waveRaf = null;
  function measure() { centres = frames.map((f) => f.offsetLeft + f.offsetWidth / 2); size = frames[0].offsetWidth / 356; }
  measure();
  window.addEventListener("load", measure);

  function wave(now) {
    waveRaf = null;
    if (!visible) return;
    waveRaf = requestAnimationFrame(wave);
    const speed = down ? Math.abs(lastV) : Math.abs(v);
    const target = Math.min(WAVE.max, WAVE.idle + speed * WAVE.perSpeed) * size;
    amp += (target - amp) * (target > amp ? 0.18 : 0.04);
    phase += 0.012 + (down ? lastV : v) * 0.02;
    lastV *= 0.85;
    const mid = strip.clientWidth / 2;
    for (let i = 0; i < frames.length; i++) {
      const cx = x + centres[i] - mid;
      const a = cx * WAVE.length + phase + now * 0.0004;
      const y = Math.sin(a) * amp;
      const slope = Math.cos(a) * amp * WAVE.length;          // how steep the wave is here
      let lift = 0;
      if (hoverX !== null && !down) {
        const d = (x + centres[i] - hoverX) / 260;
        lift = Math.exp(-d * d) * WAVE.lift;
      }
      frames[i].style.transform = `translate3d(0,${(y - lift).toFixed(2)}px,0) rotate(${(Math.atan(slope) * 57.3).toFixed(2)}deg) scale(${(1 + lift / 400).toFixed(4)})`;
    }
  }
  if (!reduce) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible && !waveRaf) waveRaf = requestAnimationFrame(wave);
    }).observe(strip);
    strip.addEventListener("pointermove", (e) => {
      const r = strip.getBoundingClientRect();
      hoverX = e.clientX - r.left;
      if (down) lastV = v;
    });
    strip.addEventListener("pointerleave", () => { hoverX = null; });
  }

  /* ---------- lightbox ---------- */
  if (!box) return;
  const img = document.getElementById("lb-img");
  const cap = document.getElementById("lb-caption");
  const print = box.querySelector(".lightbox__print");
  let index = 0, lastFocus = null;

  function show(i) {
    index = (i + imgs.length) % imgs.length;
    img.src = imgs[index].currentSrc || imgs[index].src;
    img.alt = imgs[index].alt;
    cap.textContent = imgs[index].dataset.caption || "";
    // replay the print animation
    print.style.animation = "none"; void print.offsetWidth; print.style.animation = "";
  }
  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    box.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("lb-close").focus();
  }
  function close() {
    box.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  document.getElementById("lb-close").addEventListener("click", close);
  document.getElementById("lb-prev").addEventListener("click", () => show(index - 1));
  document.getElementById("lb-next").addEventListener("click", () => show(index + 1));
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
    if (e.key === "Tab") { // keep focus inside the viewer
      const f = Array.from(box.querySelectorAll("button"));
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
})();
