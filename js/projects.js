/* ==========================================================================
   Project cards: click (or press Enter / Space) to flip a card over.
   Links on the back still open normally.
   ========================================================================== */
(function () {
  document.querySelectorAll(".project").forEach((card) => {
    const flip = () => {
      const on = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", on);
    };
    card.addEventListener("click", (e) => { if (!e.target.closest("a")) flip(); });
    card.addEventListener("keydown", (e) => {
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
    });
  });
})();
