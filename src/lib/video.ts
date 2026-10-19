export function videoEmbedUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.replace(/^www\./, "");
    if (host === "vimeo.com") {
      const match = /^\/(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/.exec(url.pathname);
      if (!match) return null;
      const embed = new URL(`https://player.vimeo.com/video/${match[1]}`);
      const hash = match[2] || url.searchParams.get("h");
      if (hash) embed.searchParams.set("h", hash);
      embed.searchParams.set("dnt", "1");
      return embed.href;
    }
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1).replace(/\/$/, "")
        : host === "youtube.com" && url.pathname === "/watch"
          ? url.searchParams.get("v")
          : null;
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}`;
  } catch {
    return null;
  }
}
