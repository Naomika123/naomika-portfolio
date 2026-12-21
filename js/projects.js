/* ==========================================================================
   Project pop-up: click (or press Enter on) a project card to open its
   details in a panel over the page, like opening a page in Notion.
   Close with ×, Esc, or a click outside the panel.
   ========================================================================== */
(function () {
  const peek = document.getElementById("peek");
  if (!peek) return;
  const cover = document.getElementById("peek-cover");
  const title = document.getElementById("peek-title");
  const line = document.getElementById("peek-line");
  const details = document.getElementById("peek-details");
  const closeBtn = document.getElementById("peek-close");
  let lastCard = null;

  function open(card) {
    lastCard = card;
    const img = card.querySelector("img");
    cover.innerHTML = "";
    if (img) cover.append(img.cloneNode());
    title.textContent = card.querySelector("h3").textContent;
    line.innerHTML = card.querySelector("p").innerHTML;
    // the small line under the name (an <h4> on the card), if there is one
    const award = document.getElementById("peek-award"), h4 = card.querySelector("h4");
    award.textContent = h4 ? h4.textContent.trim() : "";
    award.hidden = !h4 || !award.textContent;
    details.innerHTML = card.querySelector(".project__details").innerHTML;
    peek.hidden = false;
    peek.scrollTop = 0;
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  }
  function close() {
    peek.hidden = true;
    document.body.style.overflow = "";
    if (lastCard) lastCard.focus();
  }

  document.querySelectorAll(".project").forEach((card) => {
    card.addEventListener("click", () => open(card));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(card); }
    });
  });
  closeBtn.addEventListener("click", close);
  peek.addEventListener("click", (e) => { if (e.target === peek) close(); });
  document.addEventListener("keydown", (e) => {
    if (peek.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "Tab") { // keep focus inside the pop-up
      const items = Array.from(peek.querySelectorAll("button, a[href]"));
      const i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    }
  });
})();
