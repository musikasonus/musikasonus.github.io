(() => {
  "use strict";
  const english = document.documentElement.lang === "en";
  for (const link of document.querySelectorAll("[data-language-switch]")) {
    link.addEventListener("click", () => {
      const target = new URL(link.href);
      target.search = location.search;
      target.hash = location.hash;
      link.href = target.href;
    });
  }
  const viewer = document.querySelector("#lightbox");
  const photo = document.querySelector("#lightbox-image");
  const viewerTitle = document.querySelector("#lightbox-title");
  const count = document.querySelector("#lightbox-count");
  const full = document.querySelector("#lightbox-full");
  let items = [];
  let activeImage = 0;
  let returnFocus = null;

  function showImage(index) {
    activeImage = (index + items.length) % items.length;
    const item = items[activeImage];
    viewerTitle.textContent = item.title;
    photo.alt = item.title;
    photo.src = item.src;
    full.href = item.src;
    count.textContent = `${activeImage + 1} / ${items.length}`;
    viewer.querySelector("[data-lb-prev]").hidden = items.length === 1;
    viewer.querySelector("[data-lb-next]").hidden = items.length === 1;
  }

  window.openCrownGallery = (gallery, index, trigger) => {
    if (!viewer || !gallery.length || typeof viewer.showModal !== "function") return false;
    items = gallery;
    returnFocus = trigger;
    showImage(index);
    if (!viewer.open) viewer.showModal();
    viewer.querySelector("[data-lb-close]").focus();
    return true;
  };

  if (viewer) {
    viewer.querySelector("[data-lb-close]").addEventListener("click", () => viewer.close());
    viewer.querySelector("[data-lb-prev]").addEventListener("click", () => showImage(activeImage - 1));
    viewer.querySelector("[data-lb-next]").addEventListener("click", () => showImage(activeImage + 1));
    viewer.addEventListener("click", (event) => {
      if (event.target === viewer) viewer.close();
    });
    viewer.addEventListener("close", () => {
      photo.removeAttribute("src");
      returnFocus?.focus();
    });
    viewer.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      showImage(activeImage + (event.key === "ArrowRight" ? 1 : -1));
    });
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[data-lightbox]");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const links = Array.from(document.querySelectorAll("a[data-lightbox]"))
        .filter((entry) => entry.dataset.lightbox === link.dataset.lightbox);
      const gallery = links.map((entry) => ({ src: entry.href, title: entry.dataset.title }));
      if (window.openCrownGallery(gallery, links.indexOf(link), link)) event.preventDefault();
    });
  }

  for (const container of document.querySelectorAll("[data-youtube]")) {
    const playLink = container.querySelector(".play-button");
    const id = container.dataset.youtube;
    if (!playLink || !/^[\w-]{11}$/.test(id)) continue;

    if (!["http:", "https:"].includes(location.protocol)) {
      const note = document.createElement("p");
      note.className = "player-note";
      note.textContent = english
        ? "Local preview: the button opens the episode on YouTube. To use the embedded player, serve the site over HTTP or publish it on GitHub Pages."
        : "Vista local: el botón abre el episodio en YouTube. Para usar el reproductor integrado, sirve el sitio por HTTP o publícalo en GitHub Pages.";
      container.after(note);
      continue;
    }

    playLink.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const player = document.createElement("iframe");
      player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      player.title = `Musika · ${container.dataset.videoTitle}`;
      player.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      player.allowFullscreen = true;
      player.referrerPolicy = "strict-origin-when-cross-origin";
      container.replaceChildren(player);
      player.focus();
    });
  }

  const route = document.querySelector("#route-video");
  if (route) {
    const stops = Array.from(document.querySelectorAll("[data-route-time]"));
    const caption = document.querySelector("#route-caption");
    let lastStop = -1;
    function selectStop(index) {
      if (index === lastStop) return;
      stops[lastStop]?.removeAttribute("aria-current");
      const stop = stops[index];
      stop.setAttribute("aria-current", "step");
      caption.textContent = stop.querySelector("strong").textContent;
      lastStop = index;
    }

    function seek(index, play) {
      const stop = stops[index];
      if (!stop) return;
      route.currentTime = Number(stop.dataset.routeTime);
      selectStop(index);
      if (play) route.play().catch(() => {});
    }

    function jumpFromHash() {
      const match = /^#etapa-(\d{2})$/.exec(location.hash);
      if (match) seek(Number(match[1]), false);
    }

    stops.forEach((stop, index) => {
      stop.addEventListener("click", () => {
        seek(index, true);
        history.replaceState(null, "", `#etapa-${String(index).padStart(2, "0")}`);
      });
    });
    route.addEventListener("timeupdate", () => {
      const index = stops.findLastIndex((stop) => Number(stop.dataset.routeTime) <= route.currentTime + 0.02);
      selectStop(Math.max(0, index));
    });
    window.addEventListener("hashchange", jumpFromHash);
    selectStop(0);
    jumpFromHash();
  }
})();
