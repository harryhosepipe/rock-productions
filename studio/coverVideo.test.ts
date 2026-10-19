import { expect, test } from "vite-plus/test";
import { validateCoverVideoAsset } from "./coverVideo";

test("accepts small MP4 and WebM preview files including the size limit", () => {
  expect(validateCoverVideoAsset({ mimeType: "video/mp4", size: 10 * 1024 * 1024 })).toBe(true);
  expect(validateCoverVideoAsset({ mimeType: "video/webm", size: 1024 })).toBe(true);
});

test("rejects missing files, unsupported formats, and oversized previews", () => {
  expect(validateCoverVideoAsset(null)).toMatch(/missing/);
  expect(validateCoverVideoAsset({ mimeType: "video/quicktime", size: 1024 })).toMatch(/MP4/);
  expect(validateCoverVideoAsset({ mimeType: "video/mp4", size: 10 * 1024 * 1024 + 1 })).toMatch(
    /10 MB/,
  );
});
