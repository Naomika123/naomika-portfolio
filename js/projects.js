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

  const yt = (id, onCard) =>
    `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1` +
    (onCard ? "&controls=0&disablekb=1" : "&controls=1");

  const isFile = (v) => /\.(mp4|webm|mov)$/i.test(v);
  const fileVideo = (card, onCard) =>
    `<video src="${card.dataset.video}" ${card.dataset.poster ? `poster="${card.dataset.poster}"` : ""} muted autoplay loop playsinline ` +
    (onCard ? `preload="metadata" tabindex="-1" aria-hidden="true"></video>` : `controls preload="auto"></video>`);

  /* Cards with data-video play that video (muted, looping) in place of their picture */
  document.querySelectorAll(".project[data-video]").forEach((card) => {
    const img = card.querySelector("img");
    const box = document.createElement("div");
    box.className = "project__video";
    box.innerHTML = isFile(card.dataset.video) ? fileVideo(card, true) : `<iframe src="${yt(card.dataset.video, true)}" title="${card.querySelector("h3").textContent} video" tabindex="-1"
      allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    if (img) img.replaceWith(box); else card.prepend(box);
    box.dataset.alt = img ? img.alt : "";
  });

  /* Pop-up cover: the video (if any) then the gallery pictures, with arrows when there's more than one */
  let slides = [], at = 0;
  function buildCover(card) {
    cover.innerHTML = "";
    slides = [];
    if (card.dataset.video) slides.push({ video: card.dataset.video, card });
    const gallery = (card.dataset.gallery || "").split(",").map((x) => x.trim()).filter(Boolean);
    const img = card.querySelector("img");
    if (!slides.length && img) slides.push({ src: img.src, alt: img.alt });
    gallery.forEach((src, i) => slides.push({ src, alt: `${card.querySelector("h3").textContent} picture ${i + 1}` }));
    const track = document.createElement("div");
    track.className = "peek__slides";
    slides.forEach((sl) => {
      const el = document.createElement("div");
      el.className = "peek__slide";
      el.innerHTML = sl.video && isFile(sl.video) ? fileVideo(sl.card, false)
        : sl.video
        ? `<iframe src="${yt(sl.video, false)}" title="Project video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
        : `<img src="${sl.src}" alt="${sl.alt}" />`;
      track.append(el);
    });
    cover.append(track);
    if (slides.length > 1) {
      cover.insertAdjacentHTML("beforeend",
        `<button class="peek__arrow peek__arrow--prev" type="button" aria-label="Previous picture">‹</button>
         <button class="peek__arrow peek__arrow--next" type="button" aria-label="Next picture">›</button>
         <div class="peek__dots">${slides.map(() => "<span></span>").join("")}</div>`);
      cover.querySelector(".peek__arrow--prev").addEventListener("click", () => go(at - 1));
      cover.querySelector(".peek__arrow--next").addEventListener("click", () => go(at + 1));
    }
    go(0);
  }
  function go(i) {
    at = (i + slides.length) % slides.length;
    const track = cover.querySelector(".peek__slides");
    if (track) track.style.transform = `translateX(${-100 * at}%)`;
    cover.querySelectorAll(".peek__dots span").forEach((d, n) => d.classList.toggle("on", n === at));
  }

  function open(card) {
    lastCard = card;
    buildCover(card);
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
    cover.innerHTML = ""; // stops the video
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
    if (e.key === "ArrowLeft" && slides.length > 1) go(at - 1);
    if (e.key === "ArrowRight" && slides.length > 1) go(at + 1);
    if (e.key === "Tab") { // keep focus inside the pop-up
      const items = Array.from(peek.querySelectorAll("button, a[href]"));
      const i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    }
  });
})();
