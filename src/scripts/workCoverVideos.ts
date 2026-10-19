// Images stay underneath the clips, including when loading or playback fails.
export function setupWorkCoverVideos(root: HTMLElement, signal: AbortSignal) {
  const videos = [...root.querySelectorAll<HTMLVideoElement>("video[data-cover-video]")];
  if (!videos.length) return () => {};

  const toggle = root.querySelector<HTMLButtonElement>("[data-video-toggle]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const nearby = new Set<HTMLVideoElement>();
  const failed = new Set<HTMLVideoElement>();
  let paused = false;

  const eligible = (video: HTMLVideoElement) =>
    root.isConnected &&
    root.dataset.view !== "list" &&
    !video.closest<HTMLElement>("[data-project]")?.hidden &&
    !motion.matches &&
    !document.hidden &&
    !paused &&
    !failed.has(video) &&
    nearby.has(video);

  const stop = (video: HTMLVideoElement) => {
    video.pause();
    video.removeAttribute("data-playing");
  };

  const sync = () => {
    if (toggle) {
      toggle.hidden =
        motion.matches ||
        root.dataset.view === "list" ||
        !videos.some(
          (video) => !failed.has(video) && !video.closest<HTMLElement>("[data-project]")?.hidden,
        );
      toggle.textContent = paused ? "Play previews" : "Pause previews";
    }
    for (const video of videos) {
      if (!eligible(video)) {
        stop(video);
        continue;
      }
      if (!video.hasAttribute("src")) video.src = video.dataset.coverVideo!;
      if (video.paused) {
        video.play().catch(() => video.removeAttribute("data-playing"));
      }
    }
  };

  for (const video of videos) {
    video.muted = true;
    if (!video.canPlayType(video.dataset.videoType || "")) failed.add(video);
    video.addEventListener(
      "playing",
      () => {
        if (eligible(video)) video.setAttribute("data-playing", "");
        else stop(video);
      },
      { signal },
    );
    video.addEventListener(
      "error",
      () => {
        failed.add(video);
        stop(video);
        sync();
      },
      { signal },
    );
  }

  // No observer support means the still image remains the usable fallback.
  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const video = entry.target as HTMLVideoElement;
              if (entry.isIntersecting) nearby.add(video);
              else nearby.delete(video);
            }
            sync();
          },
          { rootMargin: "200px", threshold: 0.01 },
        );
  videos.forEach((video) => observer?.observe(video));
  toggle?.addEventListener(
    "click",
    () => {
      paused = !paused;
      sync();
    },
    { signal },
  );
  motion.addEventListener("change", sync, { signal });
  document.addEventListener("visibilitychange", sync, { signal });
  signal.addEventListener(
    "abort",
    () => {
      observer?.disconnect();
      videos.forEach((video) => {
        stop(video);
        video.removeAttribute("src");
        video.load();
      });
    },
    { once: true },
  );
  sync();
  return sync;
}
