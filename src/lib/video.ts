// Shared by the website and Studio validation, so every link editors can publish also plays.

export interface StreamingVideo {
  provider: "Vimeo" | "YouTube";
  embedUrl: string;
}

export function parseVideoUrl(value: string): StreamingVideo | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.replace(/^(www|m)\./, "");
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const pattern =
        host === "vimeo.com" ? /^\/(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/ : /^\/video\/(\d+)\/?$/;
      const match = pattern.exec(url.pathname);
      if (!match) return null;
      const embed = new URL(`https://player.vimeo.com/video/${match[1]}`);
      const hash = match[2] || url.searchParams.get("h");
      if (hash && /^[a-zA-Z0-9]+$/.test(hash)) embed.searchParams.set("h", hash);
      embed.searchParams.set("dnt", "1");
      return { provider: "Vimeo", embedUrl: embed.href };
    }
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1).replace(/\/$/, "")
        : host === "youtube.com"
          ? url.pathname === "/watch"
            ? url.searchParams.get("v")
            : /^\/(?:embed|shorts|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1]
          : null;
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return { provider: "YouTube", embedUrl: `https://www.youtube-nocookie.com/embed/${id}` };
  } catch {
    return null;
  }
}

export function videoEmbedUrl(value: string) {
  return parseVideoUrl(value)?.embedUrl ?? null;
}
