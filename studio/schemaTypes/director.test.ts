import { expect, test } from "vite-plus/test";
import { validateVideoUrl } from "./director";

test.each([
  "https://vimeo.com/385647696",
  "https://vimeo.com/123456789/abc123def4",
  "https://www.vimeo.com/385647696/",
  "https://www.youtube.com/watch?v=oyKwBs7qki0",
  "https://youtube.com/watch?v=oyKwBs7qki0&feature=shared",
  "https://youtu.be/oyKwBs7qki0?si=example",
  "https://www.youtube.com/shorts/oyKwBs7qki0",
  "https://m.youtube.com/watch?v=oyKwBs7qki0",
  "https://player.vimeo.com/video/385647696",
  undefined,
])("accepts a streaming video link or an unset optional value: %s", (value) => {
  expect(validateVideoUrl(value)).toBe(true);
});

test.each([
  "http://vimeo.com/385647696",
  "https://vimeo.com/",
  "https://vimeo.com/gregbray",
  "https://youtube.com/watch",
  "https://youtube.com/watch?v=",
  "https://youtu.be/",
  "https://youtube.com.evil.example/watch?v=123",
  "https://youtube.com/watch?v=abc",
  "https://youtu.be/abc",
  "https://vimeo.com/385647696/not-a-hash!",
  "https://example.com/video.mp4",
  "javascript:alert(1)",
  "not a URL",
])("explains how to fix an unsupported or incomplete video link: %s", (value) => {
  expect(validateVideoUrl(value)).toContain("HTTPS Vimeo or YouTube video link");
});
