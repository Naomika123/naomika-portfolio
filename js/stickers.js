/* ==========================================================================
   Stickers — drag anything with data-sticker around its section.
   - Starting spot comes from data-x / data-y (% of the section) and data-r (deg).
     On phones, data-mx / data-my are used instead when present.
   - Where you leave them is remembered in this browser (localStorage).
   - "tidy up" puts every sticker back where it started.
   ========================================================================== */
(function () {
  document.documentElement.classList.add("js");

  const KEY = "naomi-stickers-v1";
  const phone = window.matchMedia("(max-width: 720px)");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };

  let topZ = 20;
  const boards = Array.from(document.querySelectorAll(".board"));

  boards.forEach((board, b) => {
    const stickers = Array.from(board.querySelectorAll("[data-sticker]"));

    stickers.forEach((el, i) => {
      const key = () => (phone.matches ? "m:" : "d:") + (board.id || "board" + b) + ":" + i;
      const homeFor = () => phone.matches && el.dataset.mx != null
        ? { x: +el.dataset.mx, y: +el.dataset.my }
        : { x: +el.dataset.x || 0, y: +el.dataset.y || 0 };
      let id = key();
      let home = homeFor();
      const pos = saved[id] ? { ...saved[id] } : { ...home };

      el.style.setProperty("--i", i);
      el.style.setProperty("--r", el.dataset.r || 0);
      place(el, pos);

      let start = null;
      let lastX = 0;
      let tilt = 0;

      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        el.classList.add("is-dragging");
        el.classList.remove("is-dropped");
        el.style.zIndex = ++topZ;
        const rect = board.getBoundingClientRect();
        start = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y, w: rect.width, h: rect.height };
        lastX = e.clientX;
      });

      el.addEventListener("pointermove", (e) => {
        if (!start) return;
        const dx = e.clientX - start.px;
        const dy = e.clientY - start.py;
        const maxX = 100 - (el.offsetWidth / start.w) * 40;
        const maxY = 100 - (el.offsetHeight / start.h) * 40;
        pos.x = clamp(start.x + (dx / start.w) * 100, -10, maxX);
        pos.y = clamp(start.y + (dy / start.h) * 100, -5, maxY);
        place(el, pos);
        // lean into the direction of travel, like paper in the air
        if (!reduce) {
          tilt += ((e.clientX - lastX) * 0.9 - tilt) * 0.3;
          tilt = clamp(tilt, -14, 14);
          el.style.setProperty("--tilt", tilt.toFixed(2) + "deg");
        }
        lastX = e.clientX;
      });

      const drop = () => {
        if (!start) return;
        start = null;
        tilt = 0;
        el.style.setProperty("--tilt", "0deg");
        el.classList.remove("is-dragging");
        void el.offsetWidth; // restart the slap animation
        el.classList.add("is-dropped");
        saved[id] = { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2) };
        save();
      };
      el.addEventListener("pointerup", drop);
      el.addEventListener("pointercancel", drop);
      el.addEventListener("animationend", () => el.classList.remove("is-dropped"));

      // switch between phone and desktop layouts when the window crosses the breakpoint
      phone.addEventListener("change", () => {
        id = key(); home = homeFor();
        Object.assign(pos, saved[id] || home);
        place(el, pos);
      });

      el._reset = () => { pos.x = home.x; pos.y = home.y; place(el, pos); delete saved[id]; };
    });

    // Slap the stickers on when the section first scrolls into view
    if ("IntersectionObserver" in window && stickers.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { board.classList.add("is-in"); io.disconnect(); }
        });
      }, { threshold: 0.2 });
      io.observe(board);
    } else {
      board.classList.add("is-in");
    }
  });

  document.querySelectorAll("[data-tidy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      boards.forEach((board) => {
        board.classList.add("is-tidying");
        board.querySelectorAll("[data-sticker]").forEach((el) => el._reset && el._reset());
        setTimeout(() => board.classList.remove("is-tidying"), 750);
      });
      save();
    });
  });

  function place(el, p) {
    el.style.setProperty("--x", p.x);
    el.style.setProperty("--y", p.y);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
})();
