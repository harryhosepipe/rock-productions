import EmblaCarousel, { type EmblaCarouselType } from "embla-carousel";

export class LocationCarousel extends HTMLElement {
  private carousel?: EmblaCarouselType;
  private lifetime?: AbortController;

  connectedCallback() {
    const viewport = this.querySelector<HTMLElement>(".location-viewport");
    const controls = this.querySelector<HTMLElement>(".carousel-controls");
    const previous = this.querySelector<HTMLButtonElement>("[data-carousel-prev]");
    const next = this.querySelector<HTMLButtonElement>("[data-carousel-next]");
    const count = this.querySelector<HTMLElement>("[data-carousel-count]");
    if (!viewport || !controls || !previous || !next || !count || this.carousel) return;

    this.lifetime = new AbortController();
    const { signal } = this.lifetime;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    this.dataset.enhanced = "";
    const carousel = EmblaCarousel(viewport, {
      align: "start",
      loop: true,
      dragFree: true,
      duration: 40,
      breakpoints: {
        "(prefers-reduced-motion: reduce)": { dragFree: false, duration: 0 },
      },
    });
    this.carousel = carousel;

    const update = () => {
      const index = carousel.selectedScrollSnap();
      const slides = carousel.slideNodes();
      count.textContent = `${index + 1} / ${slides.length}`;
      count.setAttribute(
        "aria-label",
        `${index + 1} of ${slides.length}: ${slides[index]?.dataset.category ?? ""}`,
      );
      previous.disabled = !carousel.canScrollPrev();
      next.disabled = !carousel.canScrollNext();
    };
    const move = (direction: number) => {
      if (direction < 0) carousel.scrollPrev(reducedMotion.matches);
      else carousel.scrollNext(reducedMotion.matches);
    };
    previous.addEventListener("click", () => move(-1), { signal });
    next.addEventListener("click", () => move(1), { signal });
    viewport.addEventListener(
      "keydown",
      (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
        if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          carousel.scrollTo(
            event.key === "Home" ? 0 : carousel.scrollSnapList().length - 1,
            reducedMotion.matches,
          );
        }
      },
      { signal },
    );
    carousel.on("pointerDown", () => {
      this.dataset.dragging = "";
    });
    carousel.on("pointerUp", () => {
      delete this.dataset.dragging;
      if (reducedMotion.matches) carousel.scrollTo(carousel.selectedScrollSnap(), true);
    });
    carousel.on("settle", update);
    carousel.on("select", update);
    carousel.on("reInit", update);
    controls.hidden = carousel.slideNodes().length < 2;
    update();
  }

  disconnectedCallback() {
    this.lifetime?.abort();
    this.carousel?.destroy();
    this.carousel = undefined;
    delete this.dataset.enhanced;
    delete this.dataset.dragging;
    const controls = this.querySelector<HTMLElement>(".carousel-controls");
    if (controls) controls.hidden = true;
  }
}
