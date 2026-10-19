import { decodeImage } from "./decodeImage";

export interface LightboxChange {
  link: HTMLAnchorElement;
  index: number;
  total: number;
}

export class ImageLightbox extends HTMLElement {
  private lifetime = new AbortController();
  private reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  private animations = new Set<Animation>();
  private revision = 0;
  private closing = false;
  private dialog!: HTMLDialogElement;
  private links: HTMLAnchorElement[] = [];
  private index = 0;
  private opener?: HTMLElement;

  get isOpen() {
    return this.dialog?.open ?? false;
  }

  connectedCallback() {
    this.lifetime = new AbortController();
    const { signal } = this.lifetime;
    this.dialog = this.querySelector("dialog")!;
    this.addEventListener(
      "click",
      (event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest<HTMLAnchorElement>("a[data-lightbox-open]");
        if (!link || link.closest("image-lightbox") !== this) return;
        if (this.open(link)) event.preventDefault();
      },
      { signal },
    );
    this.querySelector("[data-lightbox-close]")!.addEventListener("click", () => this.close(), {
      signal,
    });
    this.querySelector("[data-lightbox-previous]")!.addEventListener("click", () => this.step(-1), {
      signal,
    });
    this.querySelector("[data-lightbox-next]")!.addEventListener("click", () => this.step(1), {
      signal,
    });
    this.dialog.addEventListener(
      "keydown",
      (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (
          event.target instanceof Element &&
          event.target.closest("input, textarea, select, [contenteditable]")
        )
          return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          this.step(event.key === "ArrowLeft" ? -1 : 1);
        }
      },
      { signal },
    );
    this.dialog.addEventListener(
      "click",
      (event) => {
        if (
          event.target instanceof Element &&
          event.target.matches("dialog, .lightbox-layout, .lightbox-figure, .lightbox-image")
        )
          this.close();
      },
      { signal },
    );
    this.dialog.addEventListener(
      "close",
      () => {
        if (this.isOpen) return;
        this.revision++;
        this.closing = false;
        this.cancelAnimations();
        this.querySelector("[data-lightbox-image]")!.replaceChildren();
        if (this.opener?.isConnected && !this.opener.closest("[hidden]"))
          this.opener.focus({ preventScroll: true });
        this.opener = undefined;
        const details = this.querySelector<HTMLDetailsElement>("[data-lightbox-details]");
        if (details) details.open = false;
        this.dispatchEvent(new CustomEvent("lightbox:close", { bubbles: true }));
      },
      { signal },
    );
    this.dialog.addEventListener(
      "cancel",
      (event) => {
        event.preventDefault();
        this.close();
      },
      { signal },
    );
    this.reducedMotion.addEventListener("change", () => this.cancelAnimations(), { signal });
    document.addEventListener("astro:before-swap", () => this.close(true), { signal });
  }

  disconnectedCallback() {
    this.lifetime.abort();
    this.revision++;
    this.cancelAnimations();
    this.close(true);
  }

  open(link: HTMLAnchorElement, links?: HTMLAnchorElement[]) {
    if (typeof this.dialog?.showModal !== "function") return false;
    const source =
      link
        .querySelector<HTMLTemplateElement>("template[data-lightbox-source]")
        ?.content.querySelector("img") ?? link.querySelector("img");
    if (!source) return false;
    this.links =
      links ??
      [...this.querySelectorAll<HTMLAnchorElement>("a[data-lightbox-open]")].filter(
        (item) => !item.closest("[hidden]"),
      );
    this.index = this.links.indexOf(link);
    if (this.index < 0) {
      this.links = [link];
      this.index = 0;
    }
    if (!this.isOpen) this.opener = link;
    this.closing = false;

    // Clone an Astro-rendered Image so the built site's optimized sources are retained.
    const image = source.cloneNode(true) as HTMLImageElement;
    image.loading = "eager";
    image.sizes = "100vw";
    image.style.setProperty(
      "--lightbox-image-ratio",
      String(Number(image.getAttribute("width")) / Number(image.getAttribute("height"))),
    );
    const caption = this.dialog.querySelector<HTMLElement>("[data-lightbox-caption-output]")!;
    caption.textContent = link.dataset.lightboxCaption || image.alt;
    caption.hidden =
      this.hasAttribute("data-hide-captions") ||
      this.dialog.hasAttribute("data-has-details") ||
      !caption.textContent;
    this.querySelector("[data-lightbox-position]")!.textContent =
      `${this.index + 1} / ${this.links.length}`;
    this.querySelector<HTMLButtonElement>("[data-lightbox-previous]")!.disabled =
      this.links.length < 2;
    this.querySelector<HTMLButtonElement>("[data-lightbox-next]")!.disabled = this.links.length < 2;
    this.dispatchEvent(
      new CustomEvent<LightboxChange>("lightbox:change", {
        bubbles: true,
        detail: { link, index: this.index, total: this.links.length },
      }),
    );
    if (!this.isOpen) this.dialog.showModal();
    void this.revealImage(image);
    return true;
  }

  private cancelAnimations() {
    for (const animation of this.animations) animation.cancel();
    this.animations.clear();
  }

  private async fade(image: HTMLImageElement, from: number, to: number, duration = 320) {
    if (this.reducedMotion.matches || typeof image.animate !== "function") {
      image.style.opacity = String(to);
      return;
    }
    const animation = image.animate([{ opacity: from }, { opacity: to }], {
      duration,
      easing: "ease-out",
      fill: "both",
    });
    this.animations.add(animation);
    try {
      await animation.finished;
    } catch {
      // A new image, reduced-motion change, or page navigation can interrupt a fade.
    } finally {
      if (animation.playState === "finished") image.style.opacity = String(to);
      this.animations.delete(animation);
      animation.cancel();
    }
  }

  private async revealImage(image: HTMLImageElement) {
    const revision = ++this.revision;
    this.cancelAnimations();
    const stage = this.querySelector("[data-lightbox-image]")!;
    const previous = [
      ...stage.querySelectorAll<HTMLImageElement>("img:not([data-lightbox-pending])"),
    ].at(-1);
    stage.replaceChildren(...(previous ? [previous] : []));
    image.dataset.lightboxPending = "";
    image.style.opacity = "0";
    stage.append(image);
    const error = this.querySelector<HTMLElement>("[data-lightbox-error]")!;
    error.hidden = true;
    try {
      await decodeImage(image);
    } catch {
      if (revision !== this.revision || !this.isOpen || !this.isConnected) return;
      stage.replaceChildren();
      error.hidden = false;
      return;
    }
    if (revision !== this.revision || !this.isOpen || !this.isConnected) return;
    delete image.dataset.lightboxPending;
    image.style.opacity = "1";
    await Promise.all([
      this.fade(image, 0, 1),
      ...(previous ? [this.fade(previous, Number(getComputedStyle(previous).opacity), 0)] : []),
    ]);
    if (revision === this.revision) previous?.remove();
  }

  close(immediate = false) {
    if (!this.isOpen || (this.closing && !immediate)) return;
    this.closing = true;
    const revision = ++this.revision;
    this.cancelAnimations();
    if (immediate || !this.isConnected || this.reducedMotion.matches) {
      this.dialog.close();
      return;
    }
    const images = [...this.querySelectorAll<HTMLImageElement>("[data-lightbox-image] img")];
    void Promise.all(
      images.map((image) => this.fade(image, Number(getComputedStyle(image).opacity), 0, 220)),
    ).then(() => {
      if (revision === this.revision && this.isOpen) this.dialog.close();
    });
  }

  private step(direction: number) {
    if (this.links.length < 2) return;
    const index = (this.index + direction + this.links.length) % this.links.length;
    this.open(this.links[index]!, this.links);
  }
}

if (!customElements.get("image-lightbox")) customElements.define("image-lightbox", ImageLightbox);
