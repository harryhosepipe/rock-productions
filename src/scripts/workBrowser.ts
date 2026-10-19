import { setupWorkCoverVideos } from "./workCoverVideos";

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

class WorkBrowser extends HTMLElement {
  private lifetime = new AbortController();

  connectedCallback() {
    this.lifetime = new AbortController();
    const { signal } = this.lifetime;
    const search = this.querySelector<HTMLInputElement>('input[type="search"]');
    const toggle = this.querySelector<HTMLButtonElement>(".view-toggle");
    const label = this.querySelector<HTMLElement>("[data-view-label]");
    const count = this.querySelector<HTMLElement>("[data-count]");
    const empty = this.querySelector<HTMLElement>("[data-empty]");
    const items = [...this.querySelectorAll<HTMLElement>("[data-project]")];
    const categoryLinks = [...this.querySelectorAll<HTMLAnchorElement>(".portfolio-filters a")];
    if (!search || !toggle || !label || !count || !empty) return;
    // Restore search/view before allowing any clips to load.
    let syncVideos = () => {};
    const searchableItems = items.map((item) => ({
      item,
      text: normalize(item.dataset.search || ""),
    }));

    const updateLinks = () => {
      for (const link of categoryLinks) {
        const url = new URL(link.href);
        if (search.value.trim()) url.searchParams.set("q", search.value.trim());
        else url.searchParams.delete("q");
        if (this.dataset.view === "list") url.searchParams.set("view", "list");
        else url.searchParams.delete("view");
        link.href = `${url.pathname}${url.search}${url.hash}`;
      }
    };

    const filter = () => {
      const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
      let visible = 0;
      for (const { item, text } of searchableItems) {
        item.hidden = !words.every((word) => text.includes(word));
        if (!item.hidden) item.dataset.position = String(visible++ % 8);
      }
      count.textContent = `${visible} ${visible === 1 ? "PRODUCTION" : "PRODUCTIONS"}`;
      empty.hidden = visible > 0 || items.length === 0;
      updateLinks();
      syncVideos();
    };

    const setView = (list: boolean, animate = false) => {
      this.dataset.view = list ? "list" : "gallery";
      toggle.setAttribute("aria-pressed", String(list));
      label.textContent = list ? "View gallery" : "View list";
      if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.querySelector(".portfolio-grid")?.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 240,
          easing: "ease-out",
        });
      }
      updateLinks();
      syncVideos();
    };

    const save = () => {
      const url = new URL(location.href);
      if (search.value.trim()) url.searchParams.set("q", search.value.trim());
      else url.searchParams.delete("q");
      if (this.dataset.view === "list") url.searchParams.set("view", "list");
      else url.searchParams.delete("view");
      history.replaceState(history.state, "", url);
    };

    const restore = () => {
      const params = new URLSearchParams(location.search);
      search.value = params.get("q") || "";
      setView(params.get("view") === "list");
      filter();
    };

    restore();
    syncVideos = setupWorkCoverVideos(this, signal);
    this.querySelectorAll<HTMLElement>("[data-enhanced]").forEach((control) => {
      control.hidden = false;
    });
    search.addEventListener(
      "input",
      () => {
        filter();
        save();
      },
      { signal },
    );
    toggle.addEventListener(
      "click",
      () => {
        setView(this.dataset.view !== "list", true);
        save();
      },
      { signal },
    );
    this.querySelector("[data-clear]")?.addEventListener(
      "click",
      () => {
        search.value = "";
        filter();
        save();
        search.focus();
      },
      { signal },
    );
    window.addEventListener("popstate", restore, { signal });
  }

  disconnectedCallback() {
    this.lifetime.abort();
  }
}

if (!customElements.get("work-browser")) customElements.define("work-browser", WorkBrowser);

// Category routes use the same layout. Keep the viewport in place during the
// router's swap, before the next frame is painted, rather than jumping to a hash.
document.addEventListener("astro:before-preparation", (event) => {
  if (!event.sourceElement?.closest(".portfolio-filters a")) return;
  const left = scrollX;
  const top = scrollY;
  document.addEventListener(
    "astro:after-swap",
    () => {
      scrollTo({ left, top, behavior: "instant" });
      history.replaceState({ ...history.state, scrollX, scrollY }, "");
    },
    { once: true, signal: event.signal },
  );
});
