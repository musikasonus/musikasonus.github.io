(() => {
  "use strict";
  const data = window.CROWN_ARCHIVE;
  const english = document.documentElement.lang === "en";
  const assetBase = document.documentElement.dataset.assetBase || "";
  const form = document.querySelector("#archive-filters");
  const input = document.querySelector("#archive-search");
  const group = document.querySelector("#archive-group");
  const chapter = document.querySelector("#archive-chapter");
  const grid = document.querySelector("#archive-grid");
  const status = document.querySelector("#archive-status");
  const more = document.querySelector("#archive-more");
  const batchSize = 36;
  let visible = [];
  let shown = 0;

  const normalized = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const prepared = data.map((item) => ({
    ...item,
    title: english ? item.titleEn : item.title,
    src: assetBase + item.src,
    thumb: assetBase + item.thumb,
    query: normalized(`${item.title} ${item.titleEn} ${item.hint} ${item.tags.join(" ")} ${item.chapter ? `capítulo chapter ${item.chapter}` : ""}`)
  }));

  function tile(item, index) {
    const link = document.createElement("a");
    link.className = "still";
    link.href = item.src;
    link.dataset.group = item.group;
    const image = new Image();
    image.src = item.thumb;
    image.alt = item.title;
    image.loading = "lazy";
    image.decoding = "async";
    image.width = item.w;
    image.height = item.h;
    const label = document.createElement("span");
    label.className = "still-label";
    const text = document.createElement("span");
    text.textContent = item.title;
    if (item.chapter) {
      const chapterTag = document.createElement("small");
      chapterTag.textContent = String(item.chapter).padStart(2, "0");
      label.append(chapterTag);
    }
    const arrow = document.createElement("b");
    arrow.textContent = "↗";
    arrow.setAttribute("aria-hidden", "true");
    label.append(text, arrow);
    link.append(image, label);
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.openCrownGallery?.(visible, index, link)) event.preventDefault();
    });
    return link;
  }

  function showMore(focusNew = false) {
    const first = shown;
    const fragment = document.createDocumentFragment();
    const next = Math.min(shown + batchSize, visible.length);
    for (; shown < next; shown++) fragment.append(tile(visible[shown], shown));
    grid.append(fragment);
    more.hidden = shown >= visible.length;
    const message = english
      ? { of: "of", images: "images", empty: "No images match those filters." }
      : { of: "de", images: "imágenes", empty: "No se encontraron imágenes con esos filtros." };
    status.textContent = visible.length
      ? `${shown} ${message.of} ${visible.length} ${message.images}`
      : message.empty;
    if (focusNew) grid.children[first]?.focus();
  }

  function filter(updateUrl = true) {
    const words = normalized(input.value.trim()).split(/\s+/).filter(Boolean);
    visible = prepared.filter((item) =>
      (!group.value || item.tags.includes(group.value)) &&
      (!chapter.value || item.chapter === Number(chapter.value)) &&
      words.every((word) => item.query.includes(word))
    );
    shown = 0;
    grid.replaceChildren();
    showMore();
    if (updateUrl) {
      const url = new URL(location.href);
      for (const [k,v] of [["q",input.value.trim()],["coleccion",group.value],["capitulo",chapter.value]]) {
        if (v) url.searchParams.set(k,v);
        else url.searchParams.delete(k);
      }
      history.replaceState(null, "", url);
    }
  }

  const params = new URLSearchParams(location.search);
  input.value = params.get("q") || "";
  const groupValue = params.get("coleccion");
  const chapterValue = params.get("capitulo");
  if (Array.from(group.options).some((o) => o.value === groupValue)) group.value = groupValue;
  if (Array.from(chapter.options).some((o) => o.value === chapterValue)) chapter.value = chapterValue;
  form.addEventListener("submit", (event) => { event.preventDefault(); filter(); });
  form.addEventListener("reset", () => setTimeout(filter,0));
  input.addEventListener("input", () => filter());
  group.addEventListener("change", () => filter());
  chapter.addEventListener("change", () => filter());
  more.addEventListener("click", () => showMore(true));
  filter(false);
})();
