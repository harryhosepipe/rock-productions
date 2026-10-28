import { ImageLightbox, type LightboxChange } from "./imageLightbox";
import { locationCategories, locationTypeLabels } from "../lib/locationCategories";
import {
  locationFilterUrl,
  locationSearchText,
  matchesLocation,
  readLocationFilters,
  type LocationFilters,
  type SearchableLocation,
} from "../lib/locationSearch";

type PreviewLocation = SearchableLocation & { image: { credit?: string | null } };
type Position = { left: number; top: number; width: number; height: number };

function position(element: HTMLElement): Position {
  const rect = element.getBoundingClientRect();
  return {
    left: rect.left + scrollX,
    top: rect.top + scrollY,
    width: rect.width,
    height: rect.height,
  };
}

export class LocationBrowser extends HTMLElement {
  private lifetime = new AbortController();
  private observer?: ResizeObserver;
  private searchTimer?: ReturnType<typeof setTimeout>;
  private layoutFrame = 0;
  private revision = 0;
  private lastWidth = 0;
  private animations = new Set<Animation>();
  private reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  private records: PreviewLocation[] = [];
  private tiles = new Map<string, HTMLLIElement>();
  private searchIndex = new Map<string, string>();
  private visibleIds: string[] = [];
  private viewerId?: string;
  private filters: LocationFilters = { query: "", types: [] };
  private form!: HTMLFormElement;
  private search!: HTMLInputElement;
  private grid!: HTMLUListElement;
  private lightbox!: ImageLightbox;

  connectedCallback() {
    this.lifetime = new AbortController();
    const { signal } = this.lifetime;
    this.form = this.querySelector("form")!;
    this.search = this.querySelector('[name="q"]')!;
    this.grid = this.querySelector(".locations-grid")!;
    this.lightbox = this.querySelector<ImageLightbox>("image-lightbox")!;
    this.records = JSON.parse(
      this.querySelector("[data-location-data]")!.textContent!,
    ) as PreviewLocation[];
    this.tiles = new Map(
      [...this.querySelectorAll<HTMLLIElement>("[data-location-id]")].map((tile) => [
        tile.dataset.locationId!,
        tile,
      ]),
    );
    this.searchIndex = new Map(
      this.records.map((record) => [record._id, locationSearchText(record)]),
    );

    this.form.addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        this.queueFilters(false);
      },
      { signal },
    );
    this.search.addEventListener("input", () => this.queueFilters(true), { signal });
    this.form.addEventListener(
      "change",
      (event) => {
        if ((event.target as HTMLInputElement).name === "type") this.queueFilters(false);
      },
      { signal },
    );
    this.form.addEventListener(
      "reset",
      (event) => {
        event.preventDefault();
        this.clearFilters();
      },
      { signal },
    );
    this.querySelector("[data-clear-filters]")!.addEventListener(
      "click",
      () => this.clearFilters(),
      { signal },
    );
    this.grid.addEventListener(
      "click",
      (event) => {
        const mouse = event as MouseEvent;
        if (mouse.button !== 0 || mouse.ctrlKey || mouse.metaKey || mouse.shiftKey || mouse.altKey)
          return;
        const link = (event.target as Element).closest<HTMLAnchorElement>("[data-location-open]");
        const tile = link?.closest<HTMLLIElement>("[data-location-id]");
        if (tile && this.openViewer(tile.dataset.locationId!)) event.preventDefault();
      },
      { signal },
    );
    this.querySelector("[data-viewer-copy]")!.addEventListener(
      "click",
      () => {
        void this.copyLocationLink();
      },
      { signal },
    );
    this.lightbox.addEventListener(
      "lightbox:change",
      (event) => {
        const { link } = (event as CustomEvent<LightboxChange>).detail;
        const id = link.closest<HTMLElement>("[data-location-id]")?.dataset.locationId;
        if (id) this.updateViewer(id);
      },
      { signal },
    );
    this.lightbox.addEventListener(
      "lightbox:close",
      () => {
        this.viewerId = undefined;
        this.writeUrl();
      },
      { signal },
    );
    window.addEventListener("popstate", () => this.restoreUrl(), { signal });
    this.reducedMotion.addEventListener("change", () => this.stopAnimations(), { signal });

    this.form.hidden = false;
    this.dataset.enhanced = "true";
    this.observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (Math.abs(width - this.lastWidth) < 1) return;
      this.lastWidth = width;
      cancelAnimationFrame(this.layoutFrame);
      this.layoutFrame = requestAnimationFrame(() => {
        this.stopAnimations();
        this.layout();
      });
    });
    this.observer.observe(this.grid);
    void document.fonts.ready.then(() => {
      if (this.isConnected) this.layout();
    });
    this.restoreUrl();
  }

  disconnectedCallback() {
    this.lifetime.abort();
    this.observer?.disconnect();
    clearTimeout(this.searchTimer);
    cancelAnimationFrame(this.layoutFrame);
    this.revision++;
    this.stopAnimations();
    this.lightbox?.close();
  }

  private queueFilters(debounce: boolean) {
    clearTimeout(this.searchTimer);
    if (debounce)
      this.searchTimer = setTimeout(() => {
        void this.applyFilters(true);
      }, 160);
    else void this.applyFilters(true);
  }

  private clearFilters() {
    this.search.value = "";
    this.form.querySelectorAll<HTMLInputElement>('[name="type"]').forEach((input) => {
      input.checked = false;
    });
    this.queueFilters(false);
  }

  private restoreUrl() {
    const url = new URL(location.href);
    const filters = readLocationFilters(url);
    this.search.value = filters.query;
    this.form.querySelectorAll<HTMLInputElement>('[name="type"]').forEach((input) => {
      input.checked = filters.types.includes(input.value);
    });
    if (this.lightbox.isOpen && !url.searchParams.has("location")) this.lightbox.close();
    void this.applyFilters(false, false).then(() => {
      const id = url.searchParams.get("location");
      if (id && this.isConnected && url.href === location.href) this.openViewer(id);
    });
  }

  private stopAnimations() {
    for (const animation of this.animations) animation.cancel();
    this.animations.clear();
  }

  private runAnimation(
    element: HTMLElement,
    frames: Keyframe[],
    options: KeyframeAnimationOptions,
  ) {
    const animation = element.animate(frames, options);
    this.animations.add(animation);
    void animation.finished.catch(() => {}).finally(() => this.animations.delete(animation));
    return animation;
  }

  private layout() {
    const gap = Number.parseFloat(getComputedStyle(this.grid).columnGap) || 0;
    const sizes = [...this.tiles.values()]
      .filter((tile) => !tile.hidden)
      .map((tile) => ({
        tile,
        height: Math.ceil(tile.firstElementChild!.getBoundingClientRect().height + gap),
      }));
    // Keep long galleries below Firefox's 10,000-track limit, even in one column.
    const totalHeight = sizes.reduce((sum, { height }) => sum + height, 0);
    const rowSize = Math.max(1, Math.ceil(totalHeight / 5000));
    this.grid.style.setProperty("--location-row-size", `${rowSize}px`);
    for (const { tile, height } of sizes)
      tile.style.gridRowEnd = `span ${Math.max(1, Math.ceil(height / rowSize))}`;
  }

  private async applyFilters(animated: boolean, updateUrl = true) {
    const revision = ++this.revision;
    this.stopAnimations();
    this.filters = {
      query: this.search.value,
      types: [...this.form.querySelectorAll<HTMLInputElement>('[name="type"]:checked')].map(
        (input) => input.value,
      ),
    };
    const matches = this.records.filter((record) =>
      matchesLocation(record, this.filters, this.searchIndex.get(record._id)),
    );
    this.visibleIds = matches.map((record) => record._id);
    const wanted = new Set(this.visibleIds);
    const before = new Map(
      [...this.tiles.entries()]
        .filter(([, tile]) => !tile.hidden)
        .map(([id, tile]) => [id, position(tile)]),
    );
    const previousHeight = this.grid.getBoundingClientRect().height;
    const canAnimate =
      animated && !this.reducedMotion.matches && typeof this.grid.animate === "function";
    const exiting = [...this.tiles.entries()].filter(
      ([id, tile]) => !tile.hidden && !wanted.has(id),
    );
    const fades = canAnimate
      ? exiting.map(([, tile]) =>
          this.runAnimation(tile, [{ opacity: 1 }, { opacity: 0 }], {
            duration: 140,
            easing: "ease-out",
            fill: "forwards",
          }),
        )
      : [];
    await Promise.all(fades.map((animation) => animation.finished.catch(() => {})));
    if (revision !== this.revision || !this.isConnected) return;

    for (const [id, tile] of this.tiles) tile.hidden = !wanted.has(id);
    fades.forEach((animation) => animation.cancel());
    this.grid.dataset.visibleCount = String(matches.length);
    this.layout();
    if (canAnimate && !this.reducedMotion.matches) {
      for (const id of this.visibleIds) {
        const tile = this.tiles.get(id)!;
        const after = position(tile);
        const from = before.get(id);
        if (from && after.width && after.height) {
          const transform = `translate(${from.left - after.left}px, ${from.top - after.top}px) scale(${from.width / after.width}, ${from.height / after.height})`;
          if (transform !== "translate(0px, 0px) scale(1, 1)")
            this.runAnimation(
              tile,
              [
                { transform, transformOrigin: "0 0" },
                { transform: "none", transformOrigin: "0 0" },
              ],
              { duration: 460, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
            );
        } else
          this.runAnimation(tile, [{ opacity: 0 }, { opacity: 1 }], {
            duration: 300,
            easing: "ease-out",
          });
      }
      const height = this.grid.getBoundingClientRect().height;
      if (previousHeight !== height)
        this.runAnimation(
          this.grid,
          [{ height: `${previousHeight}px` }, { height: `${height}px` }],
          {
            duration: 460,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          },
        );
    }
    this.querySelector("[data-result-status]")!.textContent =
      `${matches.length} of ${this.records.length} views`;
    this.querySelector<HTMLElement>("[data-location-empty]")!.hidden = matches.length !== 0;
    this.form.querySelector<HTMLButtonElement>('[type="reset"]')!.disabled =
      !this.filters.query && this.filters.types.length === 0;
    const searchMatches = this.records.filter((record) =>
      matchesLocation(record, { ...this.filters, types: [] }, this.searchIndex.get(record._id)),
    );
    for (const category of locationCategories) {
      const count = searchMatches.filter((record) =>
        record.categories.includes(category.value),
      ).length;
      this.querySelector(`[data-type-count="${category.value}"]`)!.textContent = String(count);
      const input = this.form.querySelector<HTMLInputElement>(`[value="${category.value}"]`)!;
      input.disabled = count === 0 && !input.checked;
    }
    if (updateUrl) this.writeUrl();
  }

  private writeUrl(id = this.viewerId) {
    const url = locationFilterUrl(new URL(location.href), this.filters, id);
    history.replaceState(history.state, "", url);
  }

  private openViewer(id: string) {
    const link = this.tiles.get(id)?.querySelector<HTMLAnchorElement>("[data-location-open]");
    if (!link) return false;
    const ids = this.visibleIds.includes(id) ? this.visibleIds : [id];
    const links = ids.map((item) =>
      this.tiles.get(item)!.querySelector<HTMLAnchorElement>("[data-location-open]")!,
    );
    return this.lightbox.open(link, links);
  }

  private updateViewer(id: string) {
    const record = this.records.find((item) => item._id === id);
    if (!record) return;
    this.viewerId = id;
    this.querySelector("#location-viewer-title")!.textContent = record.name;
    this.querySelector("[data-viewer-types]")!.textContent = locationTypeLabels(
      record.categories,
    ).join(" / ");
    this.querySelector("[data-viewer-description]")!.textContent =
      record.description || record.image.caption || record.image.alt;
    const credit = this.querySelector<HTMLElement>("[data-viewer-credit]")!;
    credit.textContent = record.image.credit ? `Photography: ${record.image.credit}` : "";
    credit.hidden = !record.image.credit;
    this.querySelector("[data-copy-status]")!.textContent = "";
    const sharedUrl = locationFilterUrl(new URL(location.href), this.filters, id).href;
    const body = `I'm interested in ${record.name}.\n\nLocation reference: ${sharedUrl}\n\nShoot dates:\nProduction brief:\n`;
    this.querySelector<HTMLAnchorElement>("[data-viewer-enquire]")!.href =
      `mailto:${this.dataset.email}?subject=${encodeURIComponent(`Location enquiry: ${record.name}`)}&body=${encodeURIComponent(body)}`;
    this.writeUrl(id);
  }

  private async copyLocationLink() {
    const status = this.querySelector("[data-copy-status]")!;
    try {
      await navigator.clipboard.writeText(
        locationFilterUrl(new URL(location.href), this.filters, this.viewerId).href,
      );
      status.textContent = "Location link copied.";
    } catch {
      status.textContent = "Copy the address from your browser to share this location.";
    }
  }
}
