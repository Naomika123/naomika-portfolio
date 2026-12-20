/* ==========================================================================
   Tape ticker — a strip of masking tape that scrolls on its own.
   Grab it, drag it, throw it. Options in index.html:
     data-speed="0.5"      pixels per frame
     data-direction="-1"   -1 = right-to-left, 1 = left-to-right
   ========================================================================== */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-ticker]").forEach((ticker) => {
    const track = ticker.firstElementChild;
    if (!track) return;
    const speed = parseFloat(ticker.dataset.speed || "0.5");
    const dir = parseFloat(ticker.dataset.direction || "-1");

    // Repeat the words until the strip is wide enough to loop seamlessly
    const original = track.innerHTML;
    let n = 0;
    while (track.scrollWidth < window.innerWidth * 1.5 && n++ < 20) track.insertAdjacentHTML("beforeend", original);
    track.innerHTML += track.innerHTML;

    let offset = 0, velocity = speed * dir, dragging = false, hovering = false, lastX = 0, dragVel = 0;
    const half = () => track.scrollWidth / 2;

    (function frame() {
      if (!dragging) {
        const target = (hovering ? 0.3 : 1) * speed * dir;
        velocity += (target - velocity) * 0.035;
        if (!reduce) offset += velocity;
      }
      const h = half();
      if (offset <= -h) offset += h;
      if (offset > 0) offset -= h;
      track.style.transform = `translate3d(${offset}px,0,0)`;
      requestAnimationFrame(frame);
    })();

    ticker.addEventListener("pointerdown", (e) => {
      dragging = true; lastX = e.clientX; dragVel = 0;
      ticker.classList.add("dragging");
      ticker.setPointerCapture(e.pointerId);
    });
    ticker.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX; lastX = e.clientX;
      offset += dx; dragVel = dx;
    });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      velocity = Math.max(-40, Math.min(40, dragVel));
      ticker.classList.remove("dragging");
    };
    ticker.addEventListener("pointerup", release);
    ticker.addEventListener("pointercancel", release);
    ticker.addEventListener("pointerenter", () => (hovering = true));
    ticker.addEventListener("pointerleave", () => { hovering = false; release(); });
  });
})();
